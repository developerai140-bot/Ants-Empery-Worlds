(function (A) {
  'use strict';

  // Колония красных муравьёв. Держит два источника ресурсов (лист и орех) у своего гнезда.
  // Гнездо живое: рабочие собирают добычу с захваченных источников и носят её в гнездо, королева пополняет войско.
  // Бои идут не на здоровье и урон, а на шансах (см. pBlack). Королеву убили — вся колония гибнет, через сутки возрождается.
  const C = A.C, W = A.World, E = A.Ent, R = C.RED, N = C.NEST, TAU = Math.PI * 2;
  const H = function () { return E.h; };
  const Rd = A.Red = { units: [], queen: null, layT: 0 };

  Rd.alive = function () { return !!(A.state && A.state.red && A.state.red.alive); };
  Rd.list = function () { return Rd.alive() ? Rd.units : []; };

  function make(kind, atNest) {
    const nest = W.redNest, a = Math.random() * TAU, r = atNest ? nest.r + 6 : 40 + Math.random() * 120;
    const spec = kind === 'rsoldier' ? R.soldier : R.worker;
    return {
      red: true, kind: kind, x: nest.x + Math.cos(a) * r, y: nest.y + Math.sin(a) * r,
      ang: Math.random() * TAU, anim: Math.random() * 6, sgn: Math.random() < 0.5 ? -1 : 1,
      cdMax: spec.cd, speed: spec.speed, state: 'patrol', fs: 'seek', node: null, carry: null, sub: null,
      target: null, alert: 0, cd: 0, flash: 0, wx: 0, wy: 0, wt: 0, gt: 0
    };
  }

  Rd.spawn = function () {
    const nest = W.redNest;
    Rd.units = []; Rd.layT = 0;
    for (let i = 0; i < R.workers; i++) Rd.units.push(make('rworker'));
    for (let i = 0; i < R.soldiers; i++) Rd.units.push(make('rsoldier'));
    const q = { red: true, queen: true, kind: 'rqueen', x: nest.x + 8, y: nest.y - 8, ang: -Math.PI / 2, anim: 0, sgn: 1, cdMax: R.queen.cd, speed: 0, state: 'guard', cd: 0, flash: 0, carry: null };
    Rd.queen = q;
    Rd.units.push(q);
  };

  Rd.init = function () {
    if (!A.state.red.alive && Date.now() >= A.state.red.end) A.state.red = { alive: true, end: 0 };
    Rd.units = []; Rd.queen = null;
    if (A.state.red.alive) Rd.spawn();
  };

  function count(kind) { let n = 0; for (const u of Rd.units) if (u.kind === kind) n++; return n; }

  // Поражение колонии: гибнут все красные муравьи, источники свободны
  function collapse() {
    for (const u of Rd.units) { A.fx(u.x, u.y - 10, '💀', '#fff'); E.addCorpse(u.kind, u.x, u.y, u.ang); }
    Rd.units = []; Rd.queen = null;
    A.state.red = { alive: false, end: Date.now() + R.respawn * 1000 };
    A.state.stats.kills++;
    const got = A.addRes('mushroom', R.reward);
    A.Audio.win();
    A.UI.toast(A.t('toast_red_dead', got));
    A.Save.mark();
  }

  function kill(u) {
    if (u.queen) { collapse(); return; }
    const i = Rd.units.indexOf(u);
    if (i >= 0) Rd.units.splice(i, 1);
    E.addCorpse(u.kind, u.x, u.y, u.ang);
    A.fx(u.x, u.y - 8, '💀', '#fff');
    A.Audio.hit();
  }
  Rd.hit = function (u) { kill(u); };

  // ---------- шансы ----------
  function isSoldier(t) { return t !== E.player && t.kind === 'soldier'; }

  // Сколько красных муравьёв сейчас нападают на жертву t (с учётом самого нападающего u)
  function attackers(t, u) {
    let n = 0;
    for (const o of Rd.units) if (!o.queen && o.target === t && H().dist(o, t) < 36) n++;
    return Math.max(1, n + (u && u.target !== t ? 1 : 0));
  }

  // Вероятность (в процентах), что победит ЧЁРНЫЙ муравей (или игрок), когда красный u напал на жертву t.
  //  красный рабочий:  против рабочего и игрока 50/50, против солдата 0/100 (побеждает солдат)
  //  красный солдат:   против рабочего и игрока 0/100, против солдата 50/50, но каждый уровень солдат даёт +1% чёрным
  //  если нападают двое и больше, шанс победить хотя бы одного уменьшается на 2% за каждого лишнего
  Rd.pBlack = function (u, t, n) {
    const lv = A.soldierLevel() || 1, extra = 2 * (Math.max(1, n) - 1);
    let p;
    if (u.queen) p = isSoldier(t) ? 50 : 0;
    else if (u.kind === 'rworker') p = isSoldier(t) ? 100 + (lv - 1) : 50;
    else p = isSoldier(t) ? 50 + (lv - 1) : 0;
    p -= extra;
    return Math.max(0, Math.min(100, p));
  };

  function strike(u, t) {
    const n = u.queen ? 1 : attackers(t, u), p = Rd.pBlack(u, t, n);
    u.cd = u.cdMax;
    A.Audio.hit();
    A.fx(t.x, t.y - 22, '⚔ ' + Math.round(p) + '%', '#ffe9a0');
    if (Math.random() * 100 < p) kill(u);                         // победил чёрный: красный погибает
    else if (t === E.player) H().hurtPlayer(9999);                 // победил красный: гибнет чёрный муравей или игрок
    else H().damageAnt(t, 9999);
  }

  // Чёрный солдат ударил красного: рабочего убивает наверняка, солдата — 50% (+1% за уровень), королеву — 4% за удар
  Rd.soldierStrike = function (a, e) {
    const lv = A.soldierLevel() || 1;
    const p = e.queen ? 4 : (e.kind === 'rworker' ? 100 : 50 + (lv - 1));
    if (Math.random() * 100 < p) kill(e);
    else if (!e.queen) { A.fx(a.x, a.y - 14, '⚔ ' + Math.round(p) + '%', '#ffb4a0'); H().damageAnt(a, 9999); }
  };

  function findPrey(u, radius) {
    const P = E.player, h = H();
    let tgt = null, bd = radius;
    if (!A.inside && h.dist(P, N) > C.SAFE_R - 10) { const d = h.dist(u, P); if (d < bd) { bd = d; tgt = P; } }
    for (const a of E.ants) {
      if (a.loc === 'in' || Math.hypot(a.x - N.x, a.y - N.y) < C.SAFE_R - 10) continue;
      const d = h.dist(u, a);
      if (d < bd) { bd = d; tgt = a; }
    }
    return tgt;
  }

  function valid(t) {
    if (t === E.player) return !A.inside && H().dist(t, N) > C.SAFE_R - 10;
    return E.ants.indexOf(t) >= 0 && t.loc !== 'in' && Math.hypot(t.x - N.x, t.y - N.y) >= C.SAFE_R - 10;
  }

  // Красный рабочий добывает на захваченных источниках и носит добычу в гнездо
  function forage(u, dt, nest) {
    const h = H();
    if (u.fs === 'seek') {
      const nodes = W.nodes.filter(function (n) { return n.cap && n.amount > 0; });
      u.node = nodes.length ? nodes[Math.floor(Math.random() * nodes.length)] : null;
      if (u.node) u.fs = 'go';
      else { u.wt -= dt; if (u.wt <= 0) { const a = Math.random() * TAU, r = 40 + Math.random() * 100; u.wx = nest.x + Math.cos(a) * r; u.wy = nest.y + Math.sin(a) * r; u.wt = 3; } if (Math.hypot(u.wx - u.x, u.wy - u.y) > 8) h.steer(u, u.wx, u.wy, u.speed * 0.5, dt, 6); }
    } else if (u.fs === 'go') {
      if (!u.node || u.node.removed) { u.fs = 'seek'; return; }
      if (h.steer(u, u.node.x, u.node.y, u.speed * 0.8, dt, 6) < Math.max(16, u.node.hr * 0.6)) { u.fs = 'gather'; u.gt = 6; }
    } else if (u.fs === 'gather') {
      u.gt -= dt; u.anim += dt * 0.6;
      if (!u.node || u.node.removed) { u.fs = 'seek'; return; }
      if (u.gt <= 0) { u.carry = u.node.type; u.sub = u.node.sub; W.take(u.node); u.node = null; u.fs = 'home'; }
    } else if (u.fs === 'home') {
      if (h.steer(u, nest.x, nest.y, u.speed * 0.7, dt, 6) < nest.r * 0.7) { A.fx(nest.x, nest.y - 24, '+1 ' + A.ICON[u.carry], '#ffb4a0'); u.carry = null; u.sub = null; u.fs = 'seek'; u.wt = 0; }
    }
  }

  function updateUnit(u, dt) {
    const h = H(), nest = W.redNest;
    u.flash = Math.max(0, u.flash - dt); u.cd -= dt;

    if (u.queen) {                                     // королева сидит у входа и кусает тех, кто рядом
      const t = findPrey(u, 46);
      if (t && u.cd <= 0) { u.ang = Math.atan2(t.y - u.y, t.x - u.x); strike(u, t); }
      u.anim += dt * 0.6;
      return;
    }

    const leash = Math.hypot(u.x - nest.x, u.y - nest.y);
    if (u.state === 'patrol') {
      const t = findPrey(u, R.aggro);
      if (t) { u.state = 'alert'; u.alert = R.alert; u.target = t; }
      else if (u.kind === 'rworker') forage(u, dt, nest);
      else {
        u.wt -= dt;
        if (u.wt <= 0) {                               // солдаты обходят гнездо и захваченные источники
          const anchors = [nest].concat(W.nodes.filter(function (n) { return n.cap; }));
          const an = anchors[Math.floor(Math.random() * anchors.length)], a = Math.random() * TAU, r = 30 + Math.random() * 130;
          u.wx = an.x + Math.cos(a) * r; u.wy = an.y + Math.sin(a) * r; u.wt = 2.5 + Math.random() * 3;
        }
        if (Math.hypot(u.wx - u.x, u.wy - u.y) > 8) h.steer(u, u.wx, u.wy, u.speed * 0.55, dt, 6);
      }
    } else if (u.state === 'alert') {                  // красный муравей замечает чужого: короткое «!»
      const t = u.target;
      if (!t || !valid(t) || h.dist(u, t) > R.aggro * 1.2) { u.state = 'patrol'; u.target = null; }
      else {
        u.ang = h.angLerp(u.ang, Math.atan2(t.y - u.y, t.x - u.x), dt * 10);
        u.alert -= dt;
        if (u.alert <= 0) u.state = 'chase';
      }
    } else if (u.state === 'chase') {
      const t = u.target;
      if (!t || !valid(t) || leash > R.leash || h.dist(u, t) > R.aggro * 1.7) { u.state = 'return'; u.target = null; }
      else {
        const d = h.steer(u, t.x, t.y, u.speed, dt, 6);
        if (d < 22 && u.cd <= 0) strike(u, t);
      }
    } else if (u.state === 'return') {
      h.steer(u, nest.x, nest.y, u.speed, dt, 6);
      if (Math.hypot(u.x - nest.x, u.y - nest.y) < 160) u.state = 'patrol';
    }
  }

  Rd.update = function (dt) {
    const st = A.state.red;
    if (!st.alive) {
      if (Date.now() >= st.end) { A.state.red = { alive: true, end: 0 }; Rd.spawn(); A.UI.toast(A.t('toast_red_back')); A.Save.mark(); }
      return;
    }
    for (const u of Rd.units.slice()) updateUnit(u, dt);
    // королева пополняет колонию: новый рабочий раз в 40 с, солдат раз в 75 с
    Rd.layT += dt;
    if (Rd.layT >= 40) {
      Rd.layT = 0;
      if (count('rworker') < R.workers) Rd.units.push(make('rworker', true));
      else if (count('rsoldier') < R.soldiers && Math.random() < 0.55) Rd.units.push(make('rsoldier', true));
    }
  };

  // Время до возрождения колонии (секунды); 0 — колония жива
  Rd.respawnIn = function () { return Rd.alive() ? 0 : Math.max(0, (A.state.red.end - Date.now()) / 1000); };
})(window.AWE);
