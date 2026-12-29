(function (A) {
  'use strict';

  // Внутренность муравейника: подземные туннели и камеры. Игрок ходит по ним, носит добычу в нужную камеру.
  const C = A.C, N = C.NEST, E = A.Ent, TAU = Math.PI * 2;
  const In = A.Inside = { cd: 0, queen: null };

  const TUN = 90, SHAFT_W = 100, PR = 9;                       // ширина ходов и радиус игрока
  const EXIT = { x: 800, y: 60, r: 58 };                         // светлый круг-выход вверху
  const SHAFT = [800, 60, 800, 1000];
  const CH = {                                                   // камеры: центр, полуоси, ход от главного ствола
    leaf:     { x: 340,  y: 300,  rx: 230, ry: 125, tun: [800, 300, 340, 300],   seed: 1 },
    mushroom: { x: 1260, y: 300,  rx: 230, ry: 125, tun: [800, 300, 1260, 300],  seed: 2 },
    nut:      { x: 340,  y: 610,  rx: 230, ry: 125, tun: [800, 610, 340, 610],   seed: 3 },
    nursery:  { x: 1260, y: 610,  rx: 230, ry: 125, tun: [800, 610, 1260, 610],  seed: 4 },
    queen:    { x: 800,  y: 1010, rx: 290, ry: 150, tun: null,                  seed: 6 }
  };
  const ORDER = ['leaf', 'mushroom', 'nut', 'nursery', 'queen'];
  const CAVE = { x0: 60, y0: 0, x1: 1620, y1: 1200 };

  function built(k) { return k === 'queen' || A.state.rooms[k] >= 1; }
  In.built = built;

  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }

  // Помещается ли круг радиуса r в ходы и камеры (закрытые комнаты недоступны)
  In.fits = function (x, y, r) {
    if (Math.hypot(x - EXIT.x, y - EXIT.y) < EXIT.r - r) return true;
    if (segDist(x, y, SHAFT[0], SHAFT[1], SHAFT[2], SHAFT[3]) < SHAFT_W / 2 - r) return true;
    for (const k of ORDER) {
      if (!built(k)) continue;
      const c = CH[k];
      if (c.tun && segDist(x, y, c.tun[0], c.tun[1], c.tun[2], c.tun[3]) < TUN / 2 - r) return true;
      const ex = (x - c.x) / (c.rx - r), ey = (y - c.y) / (c.ry - r);
      if (ex * ex + ey * ey <= 1) return true;
    }
    return false;
  };

  // ---------- маршруты муравьёв по туннелям ----------
  const JY = { entrance: 140, leaf: 300, mushroom: 300, nut: 610, nursery: 610, queen: 1000 };   // высота развилки у ствола
  function mouthOf(room) { const c = CH[room]; return [c.x + (c.x < 800 ? 1 : -1) * (c.rx - 20), JY[room]]; }

  function buildRoute(cur, dest, tx, ty) {
    const pts = [];
    if (cur !== 'entrance') {
      if (cur !== 'queen') pts.push(mouthOf(cur));
      pts.push([800, JY[cur]]);
    }
    pts.push([800, JY[dest]]);
    if (dest !== 'entrance' && dest !== 'queen') pts.push(mouthOf(dest));
    pts.push([tx, ty]);
    return pts;
  }

  function inEllipse(x, y, c, k) { const ex = (x - c.x) / (c.rx * k), ey = (y - c.y) / (c.ry * k); return ex * ex + ey * ey < 1; }

  // Случайная точка в комнате королевы
  // Личинка действительно внутри комнаты ясель (бонус скорости только там)
  In.inNursery = function (l) { return built('nursery') && inEllipse(l.x, l.y, CH.nursery, 1.0); };

  In.queenPoint = function (k0, k1) {
    const c = CH.queen, a = Math.random() * TAU, r = Math.sqrt((k0 || 0.1) * (k0 || 0.1) + Math.random() * ((k1 || 0.6) * (k1 || 0.6) - (k0 || 0.1) * (k0 || 0.1)));
    return { x: c.x + Math.cos(a) * c.rx * r, y: c.y + Math.sin(a) * c.ry * r * 0.9 };
  };

  In.placeNewborn = function (a) {                     // муравей появляется в комнате королевы
    const p = In.queenPoint(0.15, 0.6);
    a.loc = 'in'; a.room = 'queen'; a.ix = p.x; a.iy = p.y; a.iang = Math.random() * TAU; a.wt = 0;
    a.x = N.x; a.y = N.y;
    if (a.kind === 'soldier') { a.state = 'in_leave'; In.routeExit(a); }          // солдаты сразу бегут охранять поверхность
    else a.state = 'in_idle';                                                   // рабочие бегают по комнате, пока их не распределят
  };

  In.routeExit = function (a) { a.path = buildRoute(a.room, 'entrance', 800, 72); a.pi = 0; };

  // Рабочий зашёл в муравейник с добычей: несёт её в камеру своего ресурса
  In.antEnter = function (a) {
    a.loc = 'in'; a.room = 'entrance'; a.ix = 800; a.iy = 130; a.iang = Math.PI / 2; a.x = N.x; a.y = N.y;
    if (a.carry && built(a.carry)) {
      const c = CH[a.carry], r = Math.sqrt(Math.random()) * 0.45, ang = Math.random() * TAU;
      a.path = buildRoute('entrance', a.carry, c.x + Math.cos(ang) * c.rx * r, c.y + Math.sin(ang) * c.ry * r * 0.8);
      a.pi = 0; a.state = 'in_deliver'; a.dest = a.carry;
    } else {
      if (a.carry) { a.carry = null; a.carrySub = null; }
      a.state = 'in_leave'; In.routeExit(a);
    }
  };

  function follow(a, dt, spd) {
    a.moving = false;
    if (!a.path || a.pi >= a.path.length) return true;
    const t = a.path[a.pi], dx = t[0] - a.ix, dy = t[1] - a.iy, d = Math.hypot(dx, dy);
    if (d < 6) { a.pi++; return a.pi >= a.path.length; }
    const st = Math.min(d, spd * dt);
    a.ix += dx / d * st; a.iy += dy / d * st;
    a.iang = angLerp(a.iang, Math.atan2(dy, dx), dt * 10);
    a.anim += dt * spd * 0.09;
    a.moving = true;
    return false;
  }

  In.updateAnt = function (a, dt) {
    const spd = (a.kind === 'soldier' ? C.SOLDIER.speed : C.WORKER.speed) * (a.carry ? 0.9 : 1);
    switch (a.state) {
      case 'in_idle': {                                // рабочий бегает по комнате королевы
        a.wt -= dt;
        if (a.wt <= 0) { const p = In.queenPoint(0.1, 0.75); a.wx = p.x; a.wy = p.y; a.wt = 2 + Math.random() * 4; }
        const dx = a.wx - a.ix, dy = a.wy - a.iy, d = Math.hypot(dx, dy);
        a.moving = d > 6;
        if (a.moving) {
          const st = Math.min(d, spd * 0.55 * dt);
          a.ix += dx / d * st; a.iy += dy / d * st;
          a.iang = angLerp(a.iang, Math.atan2(dy, dx), dt * 8);
          a.anim += dt * spd * 0.05;
        }
        break;
      }
      case 'in_deliver':
        if (follow(a, dt, spd)) {
          A.deliver(a.carry, 'worker', a.ix, a.iy, true);
          a.carry = null; a.carrySub = null;
          a.room = a.dest || 'queen';
          a.state = 'in_leave'; In.routeExit(a);
        }
        break;
      case 'in_leave':
        if (!a.path) In.routeExit(a);
        if (follow(a, dt, spd)) {                       // вышел на поверхность
          const ang = Math.random() * TAU;
          a.loc = 'out'; a.room = 'entrance';
          a.x = N.x + Math.cos(ang) * (N.r + 10); a.y = N.y + Math.sin(ang) * (N.r + 10);
          a.wt = 0; a.state = 'seek'; a.path = null; a.moving = false;
        }
        break;
      default:
        a.state = 'in_idle';
    }
    // комната, в которой находится муравей (для маршрутов)
    if (a.state === 'in_idle') a.room = 'queen';
    else if (a.path && a.pi > 0) { /* движение по ходам: room обновляется в конце маршрута */ }
  };

  // ---------- личинки ----------
  const SLOTS = [];
  for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) SLOTS.push({ x: CH.nursery.x - 135 + q * 90, y: CH.nursery.y - 55 + r * 55 });

  function freeSlot() {
    const used = {};
    A.state.larvae.forEach(function (l) { if (l.loc === 'nursery' && l.slot !== undefined) used[l.slot] = true; });
    for (let i = 0; i < SLOTS.length; i++) if (!used[i]) return i;
    return -1;
  }
  function nurseryCount() { return A.state.larvae.filter(function (l) { return l.loc === 'nursery'; }).length; }

  function toNursery(l) {
    const i = freeSlot();
    if (i < 0 || nurseryCount() >= A.nurseryLarvae()) return false;
    l.loc = 'nursery'; l.slot = i; l.x = SLOTS[i].x; l.y = SLOTS[i].y; l.held = false;
    return true;
  }

  In.dropLarva = function () {
    const P = E.player, p = E.inner;
    const l = A.state.larvae.find(function (x) { return x.id === P.carrySub; });
    P.carry = null; P.carrySub = null;
    if (!l) return;
    l.held = false; l.loc = 'floor'; l.slot = undefined;
    if (A.inside && built('nursery') && inEllipse(p.x, p.y, CH.nursery, 0.85) && toNursery(l)) return;
    l.x = p.x; l.y = p.y;
  };

  function pickLarva(l) {
    const P = E.player;
    P.carry = 'larva'; P.carrySub = l.id;
    l.held = true; l.loc = 'floor'; l.slot = undefined;
    A.Audio.pickup();
  }

  function angLerp(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return a + d * Math.min(1, t);
  }

  In.enter = function () {
    const P = E.player;
    A.inside = true;
    E.inner = { x: 800, y: 200, ang: Math.PI / 2, anim: 0, moving: false, dcd: 0 };
    P.near = null; P.gnode = null; P.gather = 0;
    if (!In.queen) In.queen = { x: 800, y: 1010, ang: 0, anim: 0, tx: 800, ty: 1010, wait: 1, moving: false };
    A.fade = 0.4;
    A.Audio.click();
    if (P.carry && P.carry !== 'larva' && !built(P.carry)) A.UI.toast(A.t('toast_nostore', A.t('res_' + P.carry)));
    if (!A.state.flags.h5) { A.state.flags.h5 = true; A.UI.hint(A.t('hint5'), 11000); }
    if (P.carry === 'larva' && !A.state.larvae.some(function (l) { return l.id === P.carrySub; })) { P.carry = null; P.carrySub = null; }
  };

  In.exit = function () {
    const P = E.player;
    A.inside = false; A.queenNear = false; A.takeType = null;
    P.x = N.x + 70; P.y = N.y; P.ang = 0;
    In.cd = 1.2;
    A.fade = 0.4;
    A.Audio.click();
  };

  In.update = function (dt) {
    const I = A.Input, P = E.player, p = E.inner;
    const m = Math.hypot(I.mx, I.my), spd = C.PLAYER.speed * (P.carry ? 0.9 : 1);
    p.moving = m > 0.05;
    if (p.moving) {
      const dx = I.mx * spd * dt, dy = I.my * spd * dt;
      if (In.fits(p.x + dx, p.y + dy, PR)) { p.x += dx; p.y += dy; }
      else if (In.fits(p.x + dx, p.y, PR)) p.x += dx;
      else if (In.fits(p.x, p.y + dy, PR)) p.y += dy;
      p.ang = angLerp(p.ang, Math.atan2(I.my, I.mx), dt * 14);
      p.anim += dt * spd * 0.09 * Math.min(1, m);
    }

    const S = A.state;
    p.dcd = Math.max(0, p.dcd - dt);
    p.tcd = Math.max(0, (p.tcd || 0) - dt);

    // личинки: подойти вплотную и зажать кнопку, чтобы взять; в яслях они вылупляются быстрее
    P.near = null;
    if (!P.carry) {
      let best = null, bd = 34;
      for (const l of S.larvae) {
        if (l.held) continue;
        const d = Math.hypot(l.x - p.x, l.y - p.y);
        if (d < bd) { bd = d; best = l; }
      }
      P.near = best;
      if (best && I.gather) {
        if (P.gnode !== best) { P.gnode = best; P.gather = 0; }
        P.gather += dt / 0.6;
        if (P.gather >= 1) { pickLarva(best); P.gnode = null; P.gather = 0; P.near = null; }
      } else { P.gnode = null; P.gather = 0; }
    } else { P.gnode = null; P.gather = 0; }

    if (P.carry === 'larva') {
      const l = S.larvae.find(function (x) { return x.id === P.carrySub; });
      if (!l) { P.carry = null; P.carrySub = null; }
      else {
        l.x = p.x; l.y = p.y;
        if (built('nursery') && inEllipse(p.x, p.y, CH.nursery, 0.8)) {          // в яслях личинку кладём на место
          if (toNursery(l)) { P.carry = null; P.carrySub = null; A.Audio.deliver(); A.Save.mark(); A.fx(p.x, p.y - 14, '💤', '#fff', true); }
          else if (p.tcd <= 0) { p.tcd = 2; A.UI.toast(A.t('toast_nursery_full')); }
        }
      }
    }

    // склад: в камере ресурса можно взять еду и отнести королеве
    A.takeType = null;
    if (!P.carry) {
      for (const k of ['leaf', 'mushroom', 'nut']) {
        if (built(k) && S.res[k] > 0 && inEllipse(p.x, p.y, CH[k], 0.85)) { A.takeType = k; break; }
      }
    }

    // королева: рядом появляется кнопка комнат, а принесённая еда превращается в личинку рабочего
    const qn = In.queen;
    const nq = qn && Math.hypot(qn.x - p.x, qn.y - p.y) < 105;
    A.queenNear = !!nq;
    p.fcd = Math.max(0, (p.fcd || 0) - dt);
    if (nq && P.carry && P.carry !== 'larva' && p.fcd <= 0) {
      if (A.feedQueen()) { A.fx(qn.x, qn.y - 22, '🍽️', '#fff', true); P.carry = null; P.carrySub = null; }
      else p.fcd = 2;
    }

    // взятое со склада нельзя тут же сдать обратно: сначала нужно выйти из камеры
    if (p.hold && (!P.carry || !inEllipse(p.x, p.y, CH[p.hold], 0.8))) p.hold = null;

    // добычу нужно донести до камеры своего ресурса
    if (P.carry && P.carry !== 'larva' && built(P.carry) && p.dcd <= 0 && p.hold !== P.carry) {
      const c = CH[P.carry], ex = (p.x - c.x) / (c.rx * 0.8), ey = (p.y - c.y) / (c.ry * 0.8);
      if (ex * ex + ey * ey < 1) {
        if (A.deliver(P.carry, 'player', p.x, p.y, true)) { P.carry = null; P.carrySub = null; }
        else p.dcd = 1.6;
      }
    }

    if (Math.hypot(p.x - EXIT.x, p.y - EXIT.y) < EXIT.r * 0.55) {
      if (P.carry === 'larva') {                                  // личинку нельзя вынести на поверхность
        if (p.tcd <= 0) { p.tcd = 2.5; A.UI.toast(A.t('toast_larva_exit')); }
        if (In.fits(p.x, p.y + 50, PR)) p.y += 50;
      } else In.exit();
    }

    // королева неспешно бродит по своей камере
    const q = In.queen, c = CH.queen;
    if (q) {
      q.wait -= dt;
      if (q.wait <= 0 && !q.moving) {
        const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.5;
        q.tx = c.x + Math.cos(a) * c.rx * r; q.ty = c.y + Math.sin(a) * c.ry * r; q.moving = true;
      }
      if (q.moving) {
        const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy);
        if (d < 4) { q.moving = false; q.wait = 2 + Math.random() * 4; }
        else {
          const st = Math.min(d, 22 * dt);
          q.x += dx / d * st; q.y += dy / d * st;
          q.ang = angLerp(q.ang, Math.atan2(dy, dx), dt * 3);
          q.anim += dt * 2.2;
        }
      }
    }
  };

  // ---------- рисование ----------
  let soilPat = null, floorPat = null;
  const piles = {};

  function makePats(g) {
    function tile(base, a, b, stones) {
      const c = document.createElement('canvas'); c.width = c.height = 160;
      const t = c.getContext('2d'), R = A.mulberry(base.length * 31 + 5);
      t.fillStyle = base; t.fillRect(0, 0, 160, 160);
      for (let i = 0; i < 700; i++) { t.fillStyle = R() < 0.5 ? a : b; t.fillRect(R() * 160, R() * 160, 1 + R() * 3, 1 + R() * 3); }
      for (let i = 0; i < stones; i++) {
        t.fillStyle = 'rgba(0,0,0,.18)'; t.beginPath(); t.ellipse(R() * 160, R() * 160, 2 + R() * 4, 1.5 + R() * 3, R() * 3, 0, TAU); t.fill();
        t.fillStyle = 'rgba(255,230,190,.12)'; t.beginPath(); t.ellipse(R() * 160 - 1, R() * 160 - 1, 1 + R() * 2, 1 + R() * 1.5, R() * 3, 0, TAU); t.fill();
      }
      return g.createPattern(c, 'repeat');
    }
    soilPat = tile('#3a2616', 'rgba(20,10,4,.35)', 'rgba(110,80,50,.22)', 24);
    // корешки и камешки в почве (рисуем поверх плитки почвы)
    (function () {
      const c = document.createElement('canvas'); c.width = c.height = 220;
      const t = c.getContext('2d'), R = A.mulberry(55);
      t.fillStyle = '#3a2616'; t.fillRect(0, 0, 220, 220);
      for (let i = 0; i < 1300; i++) { t.fillStyle = R() < 0.5 ? 'rgba(18,9,3,.38)' : 'rgba(120,88,55,.24)'; t.fillRect(R() * 220, R() * 220, 1 + R() * 3, 1 + R() * 3); }
      for (let i = 0; i < 9; i++) {
        const x = R() * 220, y = R() * 220;
        t.strokeStyle = 'rgba(176,140,96,.3)'; t.lineWidth = 1 + R() * 1.2; t.lineCap = 'round';
        t.beginPath(); t.moveTo(x, y); t.bezierCurveTo(x + 30 + R() * 30, y - 20, x + 40, y + 40 + R() * 30, x + 90 * (R() - 0.3), y + 80); t.stroke();
      }
      for (let i = 0; i < 20; i++) {
        const x = R() * 220, y = R() * 220, r = 2 + R() * 5;
        t.fillStyle = 'rgba(70,56,44,.8)'; t.beginPath(); t.ellipse(x, y, r, r * 0.75, R() * 3, 0, 6.3); t.fill();
        t.fillStyle = 'rgba(190,170,140,.3)'; t.beginPath(); t.ellipse(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.3, 0, 0, 6.3); t.fill();
        t.fillStyle = 'rgba(0,0,0,.25)'; t.beginPath(); t.ellipse(x + r * 0.3, y + r * 0.5, r, r * 0.35, 0, 0, 6.3); t.fill();
      }
      soilPat = g.createPattern(c, 'repeat');
    })();
    floorPat = tile('#7d5a35', 'rgba(70,44,22,.3)', 'rgba(185,145,95,.22)', 14);
  }

  function pileOf(k) {
    if (!piles[k]) {
      const R = A.mulberry(CH[k].seed * 77), c = CH[k], arr = [];
      for (let i = 0; i < 70; i++) {
        const a = R() * TAU, r = Math.sqrt(R()) * 0.7;
        arr.push({ x: c.x + Math.cos(a) * c.rx * r, y: c.y + Math.sin(a) * c.ry * r * 0.9, rot: R() * TAU, v: Math.floor(R() * 3), s: 0.85 + R() * 0.5 });
      }
      arr.sort(function (a, b) { return a.y - b.y; });
      piles[k] = arr;
    }
    return piles[k];
  }

  const SUBS = ['pine', 'birch', 'maple'];

  function label(g, text, x, y) {
    g.textAlign = 'center'; g.font = 'bold 16px system-ui, sans-serif';
    g.lineWidth = 4; g.strokeStyle = 'rgba(20,10,4,.9)'; g.fillStyle = '#ffe9b8';
    g.strokeText(text, x, y); g.fillText(text, x, y);
  }

  In.render = function (time) {
    const G = A.gfx, g = G.g, cam = G.cam, S = A.state, p = E.inner;
    if (!soilPat) makePats(g);
    cam.x = p.x; cam.y = p.y;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#1a0f07'; g.fillRect(0, 0, G.canvas.width, G.canvas.height);
    const s = cam.dpr * cam.z;
    g.setTransform(s, 0, 0, s, Math.round(-(cam.x - cam.vw / 2) * s), Math.round(-(cam.y - cam.vh / 2) * s));
    const x0 = cam.x - cam.vw / 2, y0 = cam.y - cam.vh / 2;

    g.fillStyle = soilPat; g.fillRect(x0 - 2, y0 - 2, cam.vw + 4, cam.vh + 4);

    const open = ORDER.filter(built);
    g.lineCap = 'round'; g.lineJoin = 'round';
    // тёмная кромка вокруг ходов
    g.strokeStyle = '#1f1209'; g.fillStyle = '#1f1209';
    g.lineWidth = SHAFT_W + 30; g.beginPath(); g.moveTo(SHAFT[0], SHAFT[1]); g.lineTo(SHAFT[2], SHAFT[3]); g.stroke();
    g.beginPath(); g.arc(EXIT.x, EXIT.y, EXIT.r + 16, 0, TAU); g.fill();
    open.forEach(function (k) {
      const c = CH[k];
      if (c.tun) { g.lineWidth = TUN + 30; g.beginPath(); g.moveTo(c.tun[0], c.tun[1]); g.lineTo(c.tun[2], c.tun[3]); g.stroke(); }
      g.beginPath(); g.ellipse(c.x, c.y, c.rx + 15, c.ry + 15, 0, 0, TAU); g.fill();
    });
    // пол
    g.strokeStyle = floorPat; g.fillStyle = floorPat;
    g.lineWidth = SHAFT_W; g.beginPath(); g.moveTo(SHAFT[0], SHAFT[1]); g.lineTo(SHAFT[2], SHAFT[3]); g.stroke();
    open.forEach(function (k) {
      const c = CH[k];
      if (c.tun) { g.lineWidth = TUN; g.beginPath(); g.moveTo(c.tun[0], c.tun[1]); g.lineTo(c.tun[2], c.tun[3]); g.stroke(); }
      g.beginPath(); g.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, TAU); g.fill();
    });
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 10;
    open.forEach(function (k) { const c = CH[k]; g.beginPath(); g.ellipse(c.x, c.y, c.rx - 4, c.ry - 4, 0, 0, TAU); g.stroke(); });

    // выход на поверхность
    const gl = g.createRadialGradient(EXIT.x, EXIT.y, 8, EXIT.x, EXIT.y, EXIT.r);
    gl.addColorStop(0, '#fffbe0'); gl.addColorStop(0.6, '#ffe58a'); gl.addColorStop(1, 'rgba(255,214,110,.15)');
    g.fillStyle = gl; g.beginPath(); g.arc(EXIT.x, EXIT.y, EXIT.r, 0, TAU); g.fill();
    label(g, A.t('in_exit'), EXIT.x, EXIT.y + EXIT.r + 24);

    // камеры хранения: куча добычи растёт с запасом
    ['leaf', 'mushroom', 'nut'].forEach(function (k) {
      if (!built(k)) return;
      const c = CH[k], cap = A.storeCap(k), res = S.res[k], arr = pileOf(k);
      const n = cap ? Math.ceil(Math.min(1, res / cap) * arr.length) : 0, sc = k === 'leaf' ? 1.5 : 1.3;
      for (let i = 0; i < Math.min(n, arr.length); i++) {
        const it = arr[i];
        g.save(); g.translate(it.x, it.y); g.rotate(it.rot);
        G.drawItem(g, k, 0, 0, sc * it.s, k === 'leaf' ? SUBS[it.v] : null);
        g.restore();
      }
      const b = S.build[k];
      label(g, A.t('lbl_room', A.t('room_' + k), S.rooms[k]), c.x, c.y - c.ry - 22);
    });

    // ясли: подстилки для личинок
    if (built('nursery')) {
      const c = CH.nursery;
      SLOTS.slice(0, A.nurseryLarvae()).forEach(function (sl) {
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(sl.x, sl.y + 3, 30, 15, 0, 0, TAU); g.fill();
        g.fillStyle = '#6a4b2a'; g.beginPath(); g.ellipse(sl.x, sl.y + 1, 25, 12, 0, 0, TAU); g.fill();
      });
      label(g, A.t('lbl_room', A.t('room_nursery'), S.rooms.nursery), c.x, c.y - c.ry - 22);
    }

    // королева (по бокам больше нет бесполезных «личинок»: личинки — только настоящие)
    const qc = CH.queen;
    if (In.queen) G.drawAnt(g, In.queen.x, In.queen.y, In.queen.ang, 1.0, 'queen', In.queen.anim, { still: !In.queen.moving });
    label(g, A.t('lbl_room', A.t('room_queen'), S.rooms.queen), qc.x, qc.y - qc.ry - 22);

    // личинки (на полу у королевы и в яслях)
    for (const l of S.larvae) {
      if (l.held) continue;
      G.drawLarva(g, l.x, l.y, 1 - l.t / l.total, l.kind === 'soldier', time);
    }

    // муравьи внутри: новорождённые рабочие в комнате королевы, носильщики
    for (const a of E.ants) {
      if (a.loc !== 'in') continue;
      G.drawAnt(g, a.ix, a.iy, a.iang, a.kind === 'soldier' ? 0.95 : 0.85, a.kind, a.anim, { carry: a.carry, sub: a.carrySub, still: !a.moving });
    }

    // игрок
    const P = E.player;
    G.drawAnt(g, p.x, p.y, p.ang, 0.85, 'worker', p.anim, { carry: P.carry, sub: P.carry === 'larva' ? (S.larvae.find(function (l) { return l.id === P.carrySub; }) || {}).kind : P.carrySub, still: !p.moving });
    if (P.gnode && P.gather > 0) {                                  // полоска «взять личинку»
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(p.x - 12, p.y - 20, 24, 5);
      g.fillStyle = '#ffd56b'; g.fillRect(p.x - 11, p.y - 19, 22 * Math.min(1, P.gather), 3);
    }

    // надписи (+1 🍃)
    g.textAlign = 'center'; g.font = 'bold 14px system-ui, sans-serif';
    for (const f of E.fx) {
      if (!f.inn) continue;
      const k = f.t / f.life;
      g.globalAlpha = 1 - k * k; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.6)'; g.fillStyle = f.col;
      g.strokeText(f.text, f.x, f.y - k * 26); g.fillText(f.text, f.x, f.y - k * 26);
    }
    g.globalAlpha = 1;

    // тёмные края: свет только вокруг игрока
    g.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
    const sx = cam.w / 2, sy = cam.h / 2;
    const vg = g.createRadialGradient(sx, sy, 110 * cam.z, sx, sy, 470 * cam.z);
    vg.addColorStop(0, 'rgba(10,5,2,0)'); vg.addColorStop(1, 'rgba(10,5,2,.62)');
    g.fillStyle = vg; g.fillRect(0, 0, cam.w, cam.h);
  };

  // Схема подземелья для миникарты
  In.drawMini = function (m, w, h, dpr) {
    const k = Math.min(w / (CAVE.x1 - CAVE.x0), h / (CAVE.y1 - CAVE.y0)) * 0.94;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.fillStyle = '#2a1a0e'; m.fillRect(0, 0, w, h);
    m.setTransform(k, 0, 0, k, w / 2 - (CAVE.x0 + CAVE.x1) / 2 * k, h / 2 - (CAVE.y0 + CAVE.y1) / 2 * k);
    m.lineCap = 'round'; m.strokeStyle = '#a07a4a'; m.fillStyle = '#a07a4a';
    m.lineWidth = SHAFT_W; m.beginPath(); m.moveTo(SHAFT[0], SHAFT[1]); m.lineTo(SHAFT[2], SHAFT[3]); m.stroke();
    const col = { leaf: '#6fbf4a', mushroom: '#d9503f', nut: '#c08a50', nursery: '#e8dcb0', queen: '#b08a5a' };
    ORDER.forEach(function (key) {
      if (!built(key)) return;
      const c = CH[key];
      if (c.tun) { m.lineWidth = TUN; m.beginPath(); m.moveTo(c.tun[0], c.tun[1]); m.lineTo(c.tun[2], c.tun[3]); m.stroke(); }
      m.fillStyle = col[key]; m.beginPath(); m.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, TAU); m.fill();
    });
    m.fillStyle = '#fff3b0'; m.beginPath(); m.arc(EXIT.x, EXIT.y, 50, 0, TAU); m.fill();
    const p = E.inner;
    m.fillStyle = '#fff'; m.strokeStyle = '#000'; m.lineWidth = 12;
    m.beginPath(); m.arc(p.x, p.y, 32, 0, TAU); m.fill(); m.stroke();
  };
})(window.AWE);
