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
      carry: null, carrySub: null, gather: 0, gnode: null, near: null, touch: null, flash: 0, regen: 0, sgn: 1, moving: false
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
    E.addCorpse('worker', P.x, P.y, P.ang);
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
    let touch = null, bd = 1e9;
    for (const n of W.nodes) {
      const d = Math.hypot(n.x - P.x, n.y - P.y) - n.hr - C.PLAYER.radius;
      if (d < 0 && d < bd) { bd = d; touch = n; }
    }
    P.touch = touch;                                         // источник, которого касаешься (его можно пометить флажком)
    const best = P.carry ? null : touch;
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

  // Труп остаётся на земле примерно на 5 секунд
  E.corpses = [];
  E.addCorpse = function (kind, x, y, ang) {
    if (E.corpses.length > 40) E.corpses.shift();
    E.corpses.push({ kind: kind, x: x, y: y, ang: ang || Math.random() * 6.28, t: 5, skew: (Math.random() - 0.5) * 0.9 });
  };

  function killAnt(a) {
    releaseNode(a);
    const i = E.ants.indexOf(a);
    if (i >= 0) E.ants.splice(i, 1);
    E.addCorpse(a.kind, a.x, a.y, a.ang);
    A.fx(a.x, a.y - 8, '💀', '#fff');
    A.Save.mark();
  }

  // Угрозы: охотящиеся существа (червь безобиден) и красные муравьи
  function threats() {
    const out = [];
    for (const s of E.spiders) if (C.CREATURES[s.type].hunter) out.push(s);
    return out.concat(A.Red.list());
  }

  function nearestSpider(a, r) {
    let best = null, bd = r;
    for (const s of threats()) {
      const d = dist(a, s);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  // Рабочий с заданием собирает только свой ресурс, свободный — любой ближайший. Нужна камера с местом.
  function findNode(a) {
    let best = null, bd = 1e9;
    for (const n of W.nodes) {
      if (n.type !== a.job || !n.marked) continue;                 // рабочие ходят только к источникам, которые пометил игрок
      if (n.cap && A.Red.alive()) continue;                 // источник захвачен красными муравьями
      if (!A.storeFree(n.type)) continue;
      if (Math.hypot(n.x - N.x, n.y - N.y) > 1300) continue;
      let danger = false;
      for (const s of threats()) if (Math.hypot(n.x - s.x, n.y - s.y) < 260) { danger = true; break; }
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
    const gi = A.rallyGroup.indexOf(a);
    const called = rally && gi >= 0;                      // созвано до 10 солдат, остальные охраняют гнездо
    let tgt = null, bd = C.SOLDIER.sight;
    for (const s of E.spiders.concat(A.Red.list())) {
      const d = dist(a, s);
      if (d >= bd) continue;
      const anchor = called ? dist(P, s) : Math.hypot(s.x - N.x, s.y - N.y);
      if (anchor > (called ? 330 : 320)) continue;
      bd = d; tgt = s;
    }

    if (tgt) {
      const d = steer(a, tgt.x, tgt.y, spd, dt, 6);
      if (d < 26 && a.cd <= 0) {
        a.cd = C.SOLDIER.cd;
        hitEnemy(tgt, A.soldierDmg(A.soldierLevel() || 1), a);
        A.Audio.hit();
      }
      return;
    }

    // без боя понемногу лечатся, у гнезда быстрее
    if (a.hp < a.maxhp) a.hp = Math.min(a.maxhp, a.hp + (Math.hypot(a.x - N.x, a.y - N.y) < C.SAFE_R ? 5 : 1.2) * dt);

    if (called) {
      const ang = gi * 2.4 + 0.5, r = 38 + (gi % 6) * 9;
      const tx = P.x + Math.cos(ang) * r, ty = P.y + Math.sin(ang) * r;
      if (Math.hypot(tx - a.x, ty - a.y) > 14) steer(a, tx, ty, spd * (Math.hypot(tx - a.x, ty - a.y) > 90 ? 1 : 0.8), dt, 6);
    } else {
      idleWander(a, dt, spd, 90, 150);
    }
  }

  function damageAnt(a, dmg) {
    a.hp -= dmg; a.flash = 0.15;
    if (a.hp <= 0) killAnt(a);
  }

  // ---------------- Существа ----------------
  // На карте одно существо. Новое появляется через 12 часов после того, как предыдущее убито.
  // Охотник замечает жертву: над ним «!», через 3 секунды он бросается в погоню; потерял жертву из виду — успокаивается.
  function pickType() {
    let r = Math.random();
    const keys = Object.keys(C.CREATURES);
    for (const k of keys) { if (r < C.CREATURES[k].w) return k; r -= C.CREATURES[k].w; }
    return keys[0];
  }

  function placeCreature(s) {
    for (let i = 0; i < 80; i++) {
      const ang = Math.random() * 6.28, r = 700 + Math.random() * 600;
      const x = N.x + Math.cos(ang) * r, y = N.y + Math.sin(ang) * r;
      if (W.blocked(x, y, 60) || Math.hypot(x - W.redNest.x, y - W.redNest.y) < 500) continue;
      s.x = x; s.y = y; s.hx = x; s.hy = y;
      return;
    }
    s.x = s.hx = N.x + 700; s.y = s.hy = N.y;
  }

  E.makeCreature = function (type) {
    type = type || pickType();
    const d = C.CREATURES[type];
    const s = {
      type: type, x: 0, y: 0, hx: 0, hy: 0, ang: Math.random() * 6.28, anim: Math.random() * 6,
      hp: d.hp, maxhp: d.hp, state: 'wander', target: null, alert: 0, cool: 0,
      flash: 0, wx: 0, wy: 0, wt: 0, sgn: Math.random() < 0.5 ? -1 : 1
    };
    placeCreature(s);
    s.wx = s.x; s.wy = s.y;
    return s;
  };
  E.makeSpider = E.makeCreature;

  E.initSpiders = function () {
    E.spiders.length = 0;
    const sv = A.state.creature;                    // существо из сохранения
    if (sv && sv.hp > 0 && C.CREATURES[sv.type]) {
      const s = E.makeCreature(sv.type);
      s.x = s.hx = s.wx = sv.x; s.y = s.hy = s.wy = sv.y; s.hp = sv.hp;
      E.spiders.push(s);
    }
  };

  function killCreature(s) {
    const d = C.CREATURES[s.type];
    const i = E.spiders.indexOf(s);
    if (i >= 0) E.spiders.splice(i, 1);
    A.state.stats.kills++;
    A.state.creature = null;
    A.state.creatureEnd = Date.now() + C.CREATURE.interval * 1000;    // 12 часов начинают идти только сейчас
    const got = A.addRes('mushroom', d.reward);
    if (got) A.fx(s.x, s.y - 10, '+' + got + ' ' + A.ICON.mushroom, '#fff3b0');
    A.Audio.win();
    A.UI.toast(got ? A.t('toast_creature_dead', got) : A.t('toast_creature_dead0'));
    A.Save.mark();
  }

  // Удар по врагу: существо или красный муравей
  function hitEnemy(e, dmg, by) {
    if (e.red) { A.Red.soldierStrike(by, e); return; }       // против красных муравьёв — шансы, а не здоровье и урон
    if (e.hp <= 0) return;
    e.hp -= dmg; e.flash = 0.15;
    if (e.hp <= 0) killCreature(e);
  }

  function spawnCreature() {
    if (E.spiders.length === 0 && Date.now() >= A.state.creatureEnd) {
      const s = E.makeCreature();
      E.spiders.push(s);
      A.state.creatureEnd = 0;
      A.UI.toast(A.t('toast_creature_spawn', A.t('b_' + s.type + '_name')));
      A.Save.mark();
    }
  }

  // Ближайшая жертва в радиусе: игрок (если он снаружи и вне зоны гнезда) или муравей на поверхности
  function findPrey(s, radius) {
    const P = E.player;
    let tgt = null, bd = radius;
    if (!A.inside && dist(P, N) > C.SAFE_R - 10) {
      const d = dist(s, P);
      if (d < bd) { bd = d; tgt = P; }
    }
    for (const a of E.ants) {
      if (a.loc === 'in' || Math.hypot(a.x - N.x, a.y - N.y) < C.SAFE_R - 10) continue;
      const d = dist(s, a);
      if (d < bd) { bd = d; tgt = a; }
    }
    return tgt;
  }

  function preyValid(t) { return t === E.player ? !A.inside && dist(t, N) > C.SAFE_R - 10 : (E.ants.indexOf(t) >= 0 && t.loc !== 'in' && Math.hypot(t.x - N.x, t.y - N.y) >= C.SAFE_R - 10); }

  function updateCreature(s, dt) {
    const d = C.CREATURES[s.type], P = E.player;
    s.flash = Math.max(0, s.flash - dt);
    const fromHome = Math.hypot(s.x - s.hx, s.y - s.hy);

    if (!d.hunter) {                                          // червь безобиден: просто бродит
      s.state = 'wander';
    } else if (s.state === 'cool') {                          // после убийства 1,5 с не нападает
      s.cool -= dt;
      if (s.cool <= 0) s.state = 'wander';
    } else if (s.state === 'wander' || s.state === 'return') {
      const t = s.state === 'wander' ? findPrey(s, d.vision) : null;
      if (t) { s.state = 'alert'; s.alert = C.CREATURE.alert; s.target = t; A.Audio.spawn(); }
    } else if (s.state === 'alert') {                         // заметил: «!», стоит и смотрит 3 секунды
      const t = s.target;
      if (!t || !preyValid(t) || dist(s, t) > d.vision * 1.05) { s.state = 'wander'; s.target = null; }
      else {
        s.ang = angLerp(s.ang, Math.atan2(t.y - s.y, t.x - s.x), dt * 8);
        s.alert -= dt;
        if (s.alert <= 0) s.state = 'chase';
      }
    } else if (s.state === 'chase') {                         // погоня; поле зрения шире, вышел из него — отстаёт
      let t = s.target;
      if (!t || !preyValid(t) || dist(s, t) > d.chase) t = findPrey(s, d.chase);
      if (fromHome > C.CREATURE.leash) t = null;
      s.target = t;
      if (!t) { s.state = fromHome > C.CREATURE.leash ? 'return' : 'wander'; }
      else {
        const dd = steer(s, t.x, t.y, C.PLAYER.speed * A.speedMul() * C.CREATURE.fast, dt, 12);
        if (dd < d.reach) {
          if (t === P) hurtPlayer(9999); else damageAnt(t, 9999);     // убивает с одного удара
          s.state = 'cool'; s.cool = C.CREATURE.cool; s.target = null;
        }
      }
    }

    if (s.state === 'return') {
      steer(s, s.hx, s.hy, 80, dt, 12);
      if (Math.hypot(s.x - s.hx, s.y - s.hy) < 150) { s.state = 'wander'; s.wt = 0; }
    } else if (s.state === 'wander') {
      s.wt -= dt;
      if (s.wt <= 0) {
        const ang = Math.random() * 6.28, r = 40 + Math.random() * 280;
        s.wx = s.hx + Math.cos(ang) * r; s.wy = s.hy + Math.sin(ang) * r;
        s.wt = 3 + Math.random() * 3;
      }
      if (Math.hypot(s.wx - s.x, s.wy - s.y) > 8) steer(s, s.wx, s.wy, d.wander, dt, 12);
    }

    // в зону вокруг гнезда существа не заходят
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
    for (const sp of E.spiders.slice()) updateCreature(sp, dt);
    spawnCreature();
    A.Red.update(dt);

    A.updateLarvae(dt);

    for (let i = E.corpses.length - 1; i >= 0; i--) { E.corpses[i].t -= dt; if (E.corpses[i].t <= 0) E.corpses.splice(i, 1); }
    if (A.state.rally && !A.rallyInit) { A.rallyInit = true; A.refillRally(); }
    for (let i = E.fx.length - 1; i >= 0; i--) {
      const f = E.fx[i];
      f.t += dt;
      if (f.t >= f.life) E.fx.splice(i, 1);
    }

    W.update(dt);

    // подсказка про паука
    if (!s.flags.h3) {
      for (const sp of E.spiders) {
        if ((sp.state === 'chase' || sp.state === 'alert') && sp.target === E.player) {
          s.flags.h3 = true; A.UI.hint(A.t('hint3'), 7000); break;
        }
      }
    }
  };
  // помощники для других модулей (красные муравьи)
  E.h = { steer: steer, dist: dist, angLerp: angLerp, damageAnt: damageAnt, hurtPlayer: hurtPlayer, idleWander: idleWander, killAnt: killAnt };
})(window.AWE);
