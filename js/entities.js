(function (A) {
  'use strict';

  const C = A.C, W = A.World, N = C.NEST;
  const E = A.Ent = { player: null, ants: [], spiders: [], fx: [] };

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function angLerp(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * Math.min(1, t);
  }

  // Всплывающие надписи
  A.fx = function (x, y, text, col, inn) {
    if (E.fx.length > 40) E.fx.shift();
    E.fx.push({ x: x, y: y, text: text, col: col || '#fff', t: 0, life: 1.1, inn: !!inn });   // inn — надпись внутри муравейника
  };

  // Движение к точке с обходом воды и камней. Возвращает расстояние до цели
  function steer(e, tx, ty, spd, dt, rad) {
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
    if (d < 1) return d;
    let a = Math.atan2(dy, dx);
    const base = a;
    for (let i = 0; i < 4; i++) {
      const la = base + (i ? e.sgn * i * 0.6 : 0);
      a = la;
      if (!W.blocked(e.x + Math.cos(la) * 30, e.y + Math.sin(la) * 30, rad)) break;
    }
    const step = Math.min(spd * dt, d);
    e.x += Math.cos(a) * step;
    e.y += Math.sin(a) * step;
    e.ang = angLerp(e.ang, a, dt * 10);
    e.anim += dt * spd * 0.09;
    W.collide(e, rad);
    return d;
  }

  // ---------------- Игрок ----------------
  E.initPlayer = function () {
    E.player = {
      x: N.x + 80, y: N.y + 10, ang: 0, anim: 0, hp: C.PLAYER.hp, maxhp: C.PLAYER.hp,
      carry: null, carrySub: null, gather: 0, gnode: null, near: null, flash: 0, regen: 0, sgn: 1, moving: false
    };
  };

  function hurtPlayer(dmg) {
    const P = E.player;
    if (A.inside) return;                                 // в муравейнике безопасно
    P.hp -= dmg; P.flash = 0.2; P.regen = 4;
    A.Audio.hurt(); A.Audio.vibrate(40);
    if (P.hp <= 0) killPlayer();
  }

  function killPlayer() {
    const P = E.player, s = A.state;
    const lost = Math.floor(s.res.mushroom * 0.1);
    s.res.mushroom -= lost;
    s.stats.deaths++;
    P.carry = null; P.carrySub = null; P.gnode = null; P.near = null; P.gather = 0;
    P.hp = P.maxhp; P.x = N.x + 70; P.y = N.y; P.regen = 0;
    A.Audio.die();
    A.UI.toast(A.t('toast_died', lost));
  }

  E.updatePlayer = function (dt) {
    const P = E.player, I = A.Input;
    const m = Math.hypot(I.mx, I.my);
    const spd = C.PLAYER.speed * A.speedMul() * (P.carry ? 0.9 : 1);
    P.moving = m > 0.05;
    if (P.moving) {
      P.x += I.mx * spd * dt;
      P.y += I.my * spd * dt;
      P.ang = angLerp(P.ang, Math.atan2(I.my, I.mx), dt * 14);
      P.anim += dt * spd * 0.09 * Math.min(1, m);
    }
    W.collide(P, 6);

    P.flash = Math.max(0, P.flash - dt);
    if (P.regen > 0) P.regen -= dt;
    else if (P.hp < P.maxhp) P.hp = Math.min(P.maxhp, P.hp + 6 * dt);

    // ресурс, чей хитбокс касается игрока (сам игрок ничего не подбирает)
    let best = null;
    if (!P.carry) {
      let bd = 1e9;
      for (const n of W.nodes) {
        const d = Math.hypot(n.x - P.x, n.y - P.y) - n.hr - C.PLAYER.radius;
        if (d < 0 && d < bd) { bd = d; best = n; }
      }
    }
    P.near = best;

    // сбор: нужно зажать кнопку и держать, пока заполнится полоска. Каждый раз берётся 1 единица
    if (best && I.gather) {
      if (P.gnode !== best) { P.gnode = best; P.gather = 0; }
      P.gather += dt / C.PLAYER.gatherTime;
      if (P.gather >= 1) {
        P.carry = best.type; P.carrySub = best.sub;
        W.take(best);
        P.gnode = null; P.gather = 0; P.near = null;
        A.Audio.pickup();
        A.Save.mark();
      }
    } else { P.gnode = null; P.gather = 0; }

    // вход в муравейник: нужно дойти до тёмной норы в центре гнезда
    A.Inside.cd = Math.max(0, A.Inside.cd - dt);
    if (A.Inside.cd <= 0 && dist(P, N) < 20) A.Inside.enter();
  };

  // игрок внутри: здоровье и вспышка продолжают восстанавливаться
  E.tickPlayerInside = function (dt) {
    const P = E.player;
    P.flash = Math.max(0, P.flash - dt);
    if (P.hp < P.maxhp) P.hp = Math.min(P.maxhp, P.hp + 12 * dt);
  };

  // ---------------- Муравьи ----------------
  E.makeAnt = function (kind, x, y) {
    const hp = kind === 'soldier' ? A.soldierHp(A.soldierLevel() || 1) : C.WORKER.hp;
    return {
      kind: kind, x: x, y: y, ang: Math.random() * 6.28, anim: Math.random() * 6,
      hp: hp, maxhp: hp, sgn: Math.random() < 0.5 ? -1 : 1,
      state: 'seek', node: null, timer: 0, carry: null, carrySub: null, cd: 0, flash: 0,
      wx: x, wy: y, wt: 0, idx: 0, job: null,
      loc: 'out',                                  // 'out' — на поверхности, 'in' — в муравейнике
      home: kind === 'worker' ? 'q' : 's',         // 'q' — ещё не распределялся и живёт в комнате королевы
      ix: 0, iy: 0, iang: 0, room: 'queen', path: null, pi: 0, moving: false
    };
  };

  // where: 'queen' — новорождённый в комнате королевы, 'out' — на поверхности у гнезда
  E.spawnAnt = function (kind, where) {
    const a = Math.random() * 6.28;
    const ant = E.makeAnt(kind, N.x + Math.cos(a) * (N.r + 6), N.y + Math.sin(a) * (N.r + 6));
    if (where === 'queen') A.Inside.placeNewborn(ant);
    else ant.home = 's';
    E.ants.push(ant);
    return ant;
  };

  function releaseNode(a) {
    if (a.node && a.node.claimed === a) a.node.claimed = null;
    a.node = null;
  }

  function killAnt(a) {
    releaseNode(a);
    const i = E.ants.indexOf(a);
    if (i >= 0) E.ants.splice(i, 1);
    A.fx(a.x, a.y - 8, '💀', '#fff');
    A.Save.mark();
  }

  function nearestSpider(a, r) {
    let best = null, bd = r;
    for (const s of E.spiders) {
      const d = dist(a, s);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  // Рабочий с заданием собирает только свой ресурс, свободный — любой ближайший. Нужна камера с местом.
  function findNode(a) {
    let best = null, bd = 1e9;
    for (const n of W.nodes) {
      if (n.type !== a.job) continue;
      if (!A.storeFree(n.type)) continue;
      if (Math.hypot(n.x - N.x, n.y - N.y) > 1300) continue;
      let danger = false;
      for (const s of E.spiders) if (Math.hypot(n.x - s.x, n.y - s.y) < 260) { danger = true; break; }
      if (danger) continue;
      const d = Math.hypot(n.x - a.x, n.y - a.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  // Раздаём рабочим задания по числам из меню «Распределение». Нераспределённые остаются в комнате королевы.
  E.assignJobs = function () {
    const al = A.state.alloc;
    const all = E.ants.filter(function (a) { return a.kind === 'worker'; });
    // сначала те, кто уже работал на поверхности, потом сидящие у королевы
    const ws = all.filter(function (a) { return a.home === 's'; }).concat(all.filter(function (a) { return a.home !== 's'; }));
    let i = 0;
    const want = new Map();
    ['leaf', 'mushroom', 'nut'].forEach(function (t) {
      const n = Math.min(al[t], ws.length - i);
      for (let k = 0; k < n; k++, i++) want.set(ws[i], t);
    });
    ws.forEach(function (w) {
      const t = want.get(w) || null;
      if (w.job === t) return;
      w.job = t;
      if (t) w.home = 's';
      if (w.node && w.node.type !== t) { releaseNode(w); if (w.state === 'go' || w.state === 'gather') w.state = 'seek'; }
      if (t && w.loc === 'in' && w.state === 'in_idle') { w.state = 'in_leave'; A.Inside.routeExit(w); }   // распределили: рабочий идёт к выходу
    });
  };

  function idleWander(a, dt, spd, rmin, rmax) {
    a.wt -= dt;
    if (a.wt <= 0) {
      const ang = Math.random() * 6.28, r = rmin + Math.random() * (rmax - rmin);
      a.wx = N.x + Math.cos(ang) * r; a.wy = N.y + Math.sin(ang) * r;
      a.wt = 2 + Math.random() * 3;
    }
    if (Math.hypot(a.wx - a.x, a.wy - a.y) > 6) steer(a, a.wx, a.wy, spd * 0.5, dt, 5);
  }

  function updateWorker(a, dt) {
    const spd = C.WORKER.speed * A.speedMul() * (a.carry ? 0.9 : 1);

    if (a.state !== 'flee' && nearestSpider(a, 150)) {
      releaseNode(a);
      a.state = 'flee'; a.timer = 1.2;
    }

    switch (a.state) {
      case 'flee':
        a.timer -= dt;
        steer(a, N.x, N.y, spd * 1.25, dt, 5);
        if (a.timer <= 0 && !nearestSpider(a, 200)) a.state = a.carry ? 'home' : 'seek';
        break;

      case 'seek':
        a.node = a.job ? findNode(a) : null;
        if (a.node) { a.node.claimed = a; a.state = 'go'; }
        else idleWander(a, dt, spd, 70, 160);              // снят с работы — бегает у гнезда на поверхности
        break;

      case 'go':
        if (!a.node || a.node.removed) { a.node = null; a.state = 'seek'; break; }
        if (steer(a, a.node.x, a.node.y, spd, dt, 5) < Math.max(14, a.node.hr * 0.6)) { a.state = 'gather'; a.timer = C.WORKER.gather; }
        break;

      case 'gather':
        if (!a.node || a.node.removed) { a.node = null; a.state = 'seek'; break; }
        a.timer -= dt;
        a.anim += dt * 9;
        if (a.timer <= 0) {
          a.carry = a.node.type; a.carrySub = a.node.sub;
          W.take(a.node);
          a.node = null;
          a.state = 'home';
        }
        break;

      case 'home':
        if (steer(a, N.x, N.y, spd, dt, 5) < N.r * 0.75) A.Inside.antEnter(a);   // заходит в муравейник, несёт добычу в свою комнату
        break;
    }
  }

  function updateSoldier(a, dt) {
    const P = E.player, spd = C.SOLDIER.speed * A.speedMul();
    const rally = A.state.rally;
    a.cd -= dt;

    // цель: ближайший паук поблизости (от гнезда или от игрока, если идёт сбор)
    let tgt = null, bd = C.SOLDIER.sight;
    for (const s of E.spiders) {
      const d = dist(a, s);
      if (d >= bd) continue;
      const anchor = rally ? dist(P, s) : Math.hypot(s.x - N.x, s.y - N.y);
      if (anchor > (rally ? 330 : 320)) continue;
      bd = d; tgt = s;
    }

    if (tgt) {
      const d = steer(a, tgt.x, tgt.y, spd * 1.1, dt, 6);
      if (d < 26 && a.cd <= 0) {
        a.cd = C.SOLDIER.cd;
        hitSpider(tgt, A.soldierDmg(A.soldierLevel() || 1), 'soldier');
        A.Audio.hit();
      }
      return;
    }

    // без боя понемногу лечатся, у гнезда быстрее
    if (a.hp < a.maxhp) a.hp = Math.min(a.maxhp, a.hp + (Math.hypot(a.x - N.x, a.y - N.y) < C.SAFE_R ? 5 : 1.2) * dt);

    if (rally) {
      const ang = a.idx * 2.4 + 0.5, r = 38 + (a.idx % 6) * 9;
      const tx = P.x + Math.cos(ang) * r, ty = P.y + Math.sin(ang) * r;
      if (Math.hypot(tx - a.x, ty - a.y) > 14) steer(a, tx, ty, spd * (Math.hypot(tx - a.x, ty - a.y) > 90 ? 1.15 : 0.8), dt, 6);
    } else {
      idleWander(a, dt, spd, 90, 150);
    }
  }

  function damageAnt(a, dmg) {
    a.hp -= dmg; a.flash = 0.15;
    if (a.hp <= 0) killAnt(a);
  }

  // ---------------- Существа (паук) ----------------
  // На карте одновременно не больше одного существа. Новое появляется не чаще раза в 5 минут.
  function placeSpider(s) {
    for (let i = 0; i < 80; i++) {
      const ang = Math.random() * 6.28, r = 700 + Math.random() * 600;
      const x = N.x + Math.cos(ang) * r, y = N.y + Math.sin(ang) * r;
      if (W.blocked(x, y, 50)) continue;
      s.x = x; s.y = y; s.hx = x; s.hy = y;
      return;
    }
    s.x = s.hx = N.x + 700; s.y = s.hy = N.y;
  }

  E.makeSpider = function () {
    const s = {
      x: 0, y: 0, hx: 0, hy: 0, ang: Math.random() * 6.28, anim: Math.random() * 6,
      hp: C.SPIDER.hp, maxhp: C.SPIDER.hp, state: 'wander', target: null,
      cd: 0, flash: 0, wx: 0, wy: 0, wt: 0, sgn: Math.random() < 0.5 ? -1 : 1
    };
    placeSpider(s);
    s.wx = s.x; s.wy = s.y;
    return s;
  };

  E.initSpiders = function () {
    E.spiders.length = 0;
    const sv = A.state.spider;               // паук из сохранения
    if (sv && sv.hp > 0) {
      const s = E.makeSpider();
      s.x = s.hx = s.wx = sv.x; s.y = s.hy = s.wy = sv.y; s.hp = sv.hp;
      E.spiders.push(s);
    }
  };

  function hitSpider(s, dmg, by) {
    if (s.hp <= 0) return;
    s.hp -= dmg; s.flash = 0.15;
    if (s.hp <= 0) {
      const i = E.spiders.indexOf(s);
      if (i >= 0) E.spiders.splice(i, 1);
      A.state.stats.kills++;
      const got = A.addRes('mushroom', C.SPIDER.reward);
      if (got) A.fx(s.x, s.y - 10, '+' + got + ' ' + A.ICON.mushroom, '#fff3b0');
      A.Audio.win();
      A.UI.toast(got ? A.t('toast_spider', got) : A.t('toast_spider0'));
      A.Save.mark();
    }
  }

  function spawnCreature(dt) {
    const s = A.state;
    s.spiderT = Math.max(0, s.spiderT - dt);
    if (E.spiders.length === 0 && s.spiderT <= 0) {
      E.spiders.push(E.makeSpider());
      s.spiderT = C.SPIDER.interval;
      A.UI.toast(A.t('toast_spider_spawn'));
      A.Audio.hurt();
      A.Save.mark();
    }
  }

  function updateSpider(s, dt) {
    const P = E.player;
    s.flash = Math.max(0, s.flash - dt);
    s.cd -= dt;

    // выбираем жертву
    let tgt = null, bd = C.SPIDER.aggro;
    if (dist(P, N) > C.SAFE_R - 10) {
      const d = dist(s, P);
      if (d < bd) { bd = d; tgt = P; }
    }
    for (const a of E.ants) {
      if (a.loc === 'in' || Math.hypot(a.x - N.x, a.y - N.y) < C.SAFE_R - 10) continue;
      const d = dist(s, a);
      if (d < bd * 0.8 && d < bd) { bd = d; tgt = a; }
    }
    const fromHome = Math.hypot(s.x - s.hx, s.y - s.hy);
    if (fromHome > C.SPIDER.leash) { tgt = null; s.state = 'return'; }
    s.target = tgt;

    if (tgt) {
      s.state = 'chase';
      const d = steer(s, tgt.x, tgt.y, C.PLAYER.speed * A.speedMul() * C.SPIDER.fast, dt, 14);
      if (d < 30 && s.cd <= 0) {
        s.cd = C.SPIDER.cd;
        if (tgt === P) hurtPlayer(C.SPIDER.dmg); else damageAnt(tgt, C.SPIDER.dmg);
      }
    } else if (s.state === 'return') {
      steer(s, s.hx, s.hy, 80, dt, 14);
      if (Math.hypot(s.x - s.hx, s.y - s.hy) < 150) { s.state = 'wander'; s.wt = 0; }
    } else {
      s.state = 'wander';
      s.wt -= dt;
      if (s.wt <= 0) {
        const ang = Math.random() * 6.28, r = 40 + Math.random() * 280;
        s.wx = s.hx + Math.cos(ang) * r; s.wy = s.hy + Math.sin(ang) * r;
        s.wt = 3 + Math.random() * 3;
      }
      if (Math.hypot(s.wx - s.x, s.wy - s.y) > 8) steer(s, s.wx, s.wy, C.SPIDER.speed, dt, 14);
    }

    // в зону вокруг гнезда паук не заходит
    const dn = Math.hypot(s.x - N.x, s.y - N.y);
    if (dn < C.SAFE_R) {
      const k = C.SAFE_R / (dn || 1);
      s.x = N.x + (s.x - N.x) * k; s.y = N.y + (s.y - N.y) * k;
    }
  }

  // ---------------- Общее обновление ----------------
  let jobT = 0;
  E.update = function (dt) {
    const s = A.state;

    if (A.inside) { A.Inside.update(dt); E.tickPlayerInside(dt); } else E.updatePlayer(dt);
    jobT -= dt;
    if (jobT <= 0) { jobT = 0.5; E.assignJobs(); }

    let si = 0;
    for (const a of E.ants) if (a.kind === 'soldier') a.idx = si++;
    for (const a of E.ants.slice()) {
      a.flash = Math.max(0, a.flash - dt);
      if (a.loc === 'in') A.Inside.updateAnt(a, dt);
      else if (a.kind === 'soldier') updateSoldier(a, dt); else updateWorker(a, dt);
    }
    for (const sp of E.spiders.slice()) updateSpider(sp, dt);
    spawnCreature(dt);

    A.updateLarvae(dt);

    for (let i = E.fx.length - 1; i >= 0; i--) {
      const f = E.fx[i];
      f.t += dt;
      if (f.t >= f.life) E.fx.splice(i, 1);
    }

    W.update(dt);

    // подсказка про паука
    if (!s.flags.h3) {
      for (const sp of E.spiders) {
        if (sp.state === 'chase' && sp.target === E.player) {
          s.flags.h3 = true; A.UI.hint(A.t('hint3'), 7000); break;
        }
      }
    }
  };
})(window.AWE);
