(function (A) {
  'use strict';

  // Колония красных муравьёв. Держит два источника ресурсов (лист и орех), которые лежат у её гнезда.
  // Королеву убили — вся колония гибнет, источники освобождаются, а через сутки колония возрождается.
  const C = A.C, W = A.World, E = A.Ent, R = C.RED, N = C.NEST, TAU = Math.PI * 2;
  const H = function () { return E.h; };
  const Rd = A.Red = { units: [], queen: null };

  Rd.alive = function () { return !!(A.state && A.state.red && A.state.red.alive); };
  Rd.list = function () { return Rd.alive() ? Rd.units : []; };

  function make(kind) {
    const nest = W.redNest, a = Math.random() * TAU, r = 40 + Math.random() * 120;
    const spec = kind === 'rsoldier' ? R.soldier : R.worker;
    return {
      red: true, kind: kind, x: nest.x + Math.cos(a) * r, y: nest.y + Math.sin(a) * r,
      ang: Math.random() * TAU, anim: Math.random() * 6, sgn: Math.random() < 0.5 ? -1 : 1,
      hp: spec.hp, maxhp: spec.hp, dmg: spec.dmg, cdMax: spec.cd, speed: spec.speed,
      state: 'patrol', target: null, alert: 0, cd: 0, flash: 0, wx: 0, wy: 0, wt: 0
    };
  }

  Rd.spawn = function () {
    const nest = W.redNest;
    Rd.units = [];
    for (let i = 0; i < R.workers; i++) Rd.units.push(make('rworker'));
    for (let i = 0; i < R.soldiers; i++) Rd.units.push(make('rsoldier'));
    const q = {
      red: true, queen: true, kind: 'rqueen', x: nest.x + 8, y: nest.y - 8, ang: -Math.PI / 2, anim: 0, sgn: 1,
      hp: R.queenHp, maxhp: R.queenHp, dmg: R.queen.dmg, cdMax: R.queen.cd, speed: 0, state: 'guard', cd: 0, flash: 0
    };
    Rd.queen = q;
    Rd.units.push(q);
  };

  Rd.init = function () {
    if (!A.state.red.alive && Date.now() >= A.state.red.end) A.state.red = { alive: true, end: 0 };
    Rd.units = []; Rd.queen = null;
    if (A.state.red.alive) Rd.spawn();
  };

  // Поражение колонии: гибнут все красные муравьи, источники свободны
  function collapse() {
    for (const u of Rd.units) A.fx(u.x, u.y - 10, '💀', '#fff');
    Rd.units = []; Rd.queen = null;
    A.state.red = { alive: false, end: Date.now() + R.respawn * 1000 };
    A.state.stats.kills++;
    const got = A.addRes('mushroom', R.reward);
    A.Audio.win();
    A.UI.toast(A.t('toast_red_dead', got));
    A.Save.mark();
  }

  Rd.hit = function (u, dmg) {
    if (u.hp <= 0) return;
    u.hp -= dmg; u.flash = 0.15;
    if (u.hp > 0) return;
    if (u.queen) { collapse(); return; }
    const i = Rd.units.indexOf(u);
    if (i >= 0) Rd.units.splice(i, 1);
    A.fx(u.x, u.y - 8, '💀', '#fff');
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

  function strike(u, t) {
    A.Audio.hit();
    if (t === E.player) H().hurtPlayer(u.dmg); else H().damageAnt(t, u.dmg);
    u.cd = u.cdMax;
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
      else {
        u.wt -= dt;
        if (u.wt <= 0) {                               // обходит гнездо и захваченные источники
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
  };
})(window.AWE);
