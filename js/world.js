(function (A) {
  'use strict';

  const C = A.C, N = C.NEST;
  const RN = { x: C.CENTER.x + C.RED.dx, y: C.CENTER.y + C.RED.dy, r: C.RED.r };   // гнездо красных муравьёв
  const S = C.SHAPE, CE = C.CENTER, TAU = Math.PI * 2;

  function mulberry(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  A.mulberry = mulberry;

  const W = A.World = {
    ponds: [], rocks: [], tufts: [], flowers: [], patches: [], nodes: [],
    nodeId: 1, spawnT: 0, poly: [], redNest: RN,
    bb: { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }
  };

  // ---- форма острова: многоугольник по краю + габаритный прямоугольник ----
  (function () {
    const n = 260;
    for (let i = 0; i < n; i++) {
      const t = i / n * TAU, r = A.shapeR(t);
      const x = CE.x + Math.cos(t) * S.sx * r, y = CE.y + Math.sin(t) * S.sy * r;
      W.poly.push({ x: x, y: y });
      W.bb.x0 = Math.min(W.bb.x0, x); W.bb.x1 = Math.max(W.bb.x1, x);
      W.bb.y0 = Math.min(W.bb.y0, y); W.bb.y1 = Math.max(W.bb.y1, y);
    }
    W.bb.x0 -= 60; W.bb.y0 -= 60; W.bb.x1 += 60; W.bb.y1 += 60;
  })();

  // расстояние от центра до края острова вдоль луча (dx, dy)
  W.edge = function (dx, dy) {
    const t = Math.atan2(dy / S.sy, dx / S.sx);
    return Math.hypot(S.sx * Math.cos(t), S.sy * Math.sin(t)) * A.shapeR(t);
  };

  // ---- водоёмы неправильной формы ("кляксы") ----
  function makeBlob(d) {
    const R = mulberry(d.seed);
    const b = {
      x: CE.x + d.dx, y: CE.y + d.dy, rx: d.rx, ry: d.ry, rot: d.rot,
      a2: 0.10 + R() * 0.12, a3: 0.08 + R() * 0.10, a5: 0.04 + R() * 0.06,
      p2: R() * TAU, p3: R() * TAU, p5: R() * TAU, pts: []
    };
    b.k = function (t) { return 1 + b.a2 * Math.sin(2 * t + b.p2) + b.a3 * Math.sin(3 * t + b.p3) + b.a5 * Math.sin(5 * t + b.p5); };
    // расстояние от центра до берега в направлении (dx, dy)
    b.edge = function (dx, dy) {
      const c = Math.cos(b.rot), s = Math.sin(b.rot);
      const u = (dx * c + dy * s) / b.rx, v = (-dx * s + dy * c) / b.ry;
      const t = Math.atan2(v, u);
      return Math.hypot(b.rx * Math.cos(t), b.ry * Math.sin(t)) * b.k(t);
    };
    let big = 0;
    for (let i = 0; i < 56; i++) {
      const t = i / 56 * TAU, r = b.k(t);
      const lx = Math.cos(t) * b.rx * r, ly = Math.sin(t) * b.ry * r;
      const px = lx * Math.cos(b.rot) - ly * Math.sin(b.rot), py = lx * Math.sin(b.rot) + ly * Math.cos(b.rot);
      b.pts.push({ x: px, y: py });            // относительно центра водоёма
      big = Math.max(big, Math.hypot(px, py));
    }
    b.r = big;                                  // охватывающий радиус (для отсечения невидимого)
    return b;
  }
  C.PONDS_REL.forEach(function (d) { W.ponds.push(makeBlob(d)); });

  function nearWater(x, y, pad) {
    for (const p of W.ponds) {
      const dx = x - p.x, dy = y - p.y;
      if (Math.hypot(dx, dy) < p.edge(dx, dy) + pad) return true;
    }
    return false;
  }
  W.nearWater = nearWater;

  // Препятствие ли точка (вода вокруг острова, пруд, камень)
  W.blocked = function (x, y, pad) {
    pad = pad || 0;
    const ex = x - CE.x, ey = y - CE.y;
    if (Math.hypot(ex, ey) > W.edge(ex, ey) - 14 - pad) return true;
    if (nearWater(x, y, pad)) return true;
    for (const r of W.rocks) if (Math.hypot(x - r.x, y - r.y) < r.r + pad) return true;
    return false;
  };

  // Выталкиваем существо из воды, камней и за берег острова
  W.collide = function (e, rad) {
    for (const p of W.ponds) {
      let dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      const min = p.edge(dx, dy) + rad;
      if (d < min) {
        if (d < 0.01) { d = 0.01; dx = 1; dy = 0; }
        e.x = p.x + dx / d * min; e.y = p.y + dy / d * min;
      }
    }
    for (const r of W.rocks) {
      let dx = e.x - r.x, dy = e.y - r.y, d = Math.hypot(dx, dy);
      const min = r.r + rad;
      if (d < min) {
        if (d < 0.01) { d = 0.01; dx = 1; dy = 0; }
        e.x = r.x + dx / d * min; e.y = r.y + dy / d * min;
      }
    }
    const ex = e.x - CE.x, ey = e.y - CE.y, ed = Math.hypot(ex, ey);
    const lim = W.edge(ex, ey) - 14 - rad;
    if (ed > lim) { const k = lim / ed; e.x = CE.x + ex * k; e.y = CE.y + ey * k; }
  };

  // Камень: неправильный многоугольник (вытянутый, со сколами), с гранями и пятнами для рисунка
  function makeRock(R, x, y, r) {
    const n = 9 + Math.floor(R() * 4), stretch = 0.72 + R() * 0.5, rot = R() * Math.PI, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i + (R() - 0.5) * 0.7) / n * TAU;
      const rr = r * (0.72 + R() * 0.42) * (i % 3 === 0 ? 0.88 : 1);
      let px = Math.cos(a) * rr * (1 + (stretch - 1) * 0.6), py = Math.sin(a) * rr * (1 / stretch) * 0.85;
      const c = Math.cos(rot), s = Math.sin(rot);
      pts.push({ x: px * c - py * s, y: px * s + py * c });
    }
    const facets = [], spots = [];
    for (let i = 0; i < 4; i++) {
      const a = pts[Math.floor(R() * n)], b = pts[Math.floor(R() * n)];
      facets.push([a.x * 0.95, a.y * 0.95, b.x * 0.3 - r * 0.1, b.y * 0.3 - r * 0.12]);
    }
    for (let i = 0; i < 7; i++) {
      const a = R() * TAU, d = Math.sqrt(R()) * r * 0.6;
      spots.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.8 + R() * 2.2, moss: R() < 0.35 });
    }
    return { x: x, y: y, r: r * 0.92, pts: pts, facets: facets, spots: spots, tone: Math.floor(R() * 3) };
  }

  W.init = function (saved) {
    const R = mulberry(20261222);
    W.rocks.length = 0; W.tufts.length = 0; W.flowers.length = 0; W.patches.length = 0; W.nodes.length = 0;

    const bw = W.bb.x1 - W.bb.x0, bh = W.bb.y1 - W.bb.y0;
    const rx = function () { return W.bb.x0 + R() * bw; }, ry = function () { return W.bb.y0 + R() * bh; };
    for (let i = 0, tries = 0; i < 60 && tries < 2500; tries++) {
      const r = 18 + R() * 24, x = rx(), y = ry();
      if (W.blocked(x, y, r + 30)) continue;
      if (Math.hypot(x - N.x, y - N.y) < 300 || Math.hypot(x - RN.x, y - RN.y) < 260) continue;
      let ok = true;
      for (const o of W.rocks) if (Math.hypot(x - o.x, y - o.y) < o.r + r + 30) { ok = false; break; }
      if (!ok) continue;
      W.rocks.push(makeRock(R, x, y, r));
      i++;
    }
    for (let i = 0; i < 130; i++) {
      const x = rx(), y = ry();
      if (W.blocked(x, y, 0)) continue;
      W.patches.push({ x: x, y: y, rx: 30 + R() * 70, ry: 20 + R() * 50, a: R() * 3.14 });
    }
    for (let i = 0; i < 2200; i++) {
      const x = rx(), y = ry();
      if (W.blocked(x, y, -6) || nearWater(x, y, 10)) continue;
      W.tufts.push({ x: x, y: y, s: 0.7 + R() * 0.9, a: R() * 6.28 });
    }
    for (let i = 0; i < 320; i++) {
      const x = rx(), y = ry();
      if (W.blocked(x, y, 0) || Math.hypot(x - N.x, y - N.y) < 80) continue;
      const cols = ['#f4e36b', '#f3f0e6', '#e98aa3', '#b99af0'];
      W.flowers.push({ x: x, y: y, c: cols[Math.floor(R() * cols.length)] });
    }

    // ресурсы: из сохранения или заново
    W.nodeId = 1; W.spawnT = 0;
    if (saved && saved.length) {
      for (const n of saved) {
        if (!n || !C.LIMITS[n.type] || !(n.amount > 0)) continue;
        const sub = n.sub || (n.type === 'mushroom' ? 'amanita' : null);     // грибы из сохранения 0.4 без вида — мухоморы
        const nn = W.addNode(n.type, sub, n.x, n.y, n.amount, n.max, !!n.cap);
        nn.marked = !!n.mk;
        nn.id = W.nodeId - 1;
      }
    }
    W.fill(true);
  };

  // Случайная точка для ресурса: недалеко от гнезда, но не вплотную, и не рядом с другими ресурсами
  W.randPoint = function () {
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * TAU;
      const r = C.NODE_RING.min + Math.random() * (C.NODE_RING.max - C.NODE_RING.min);
      const x = N.x + Math.cos(a) * r, y = N.y + Math.sin(a) * r;
      if (W.blocked(x, y, 40)) continue;
      let ok = true;
      for (const n of W.nodes) if (Math.hypot(n.x - x, n.y - y) < 420) { ok = false; break; }
      if (ok) return { x: x, y: y };
    }
    return null;
  };

  function roll(list) {
    let r = Math.random();
    for (const l of list) { if (r < l.chance) return l; r -= l.chance; }
    return list[0];
  }
  // Точка у гнезда красных муравьёв: так создаются захваченные источники
  W.randPointRed = function () {
    const rg = C.RED.ring;
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * TAU, r = rg[0] + Math.random() * (rg[1] - rg[0]);
      const x = RN.x + Math.cos(a) * r, y = RN.y + Math.sin(a) * r;
      if (W.blocked(x, y, 40) || Math.hypot(x - N.x, y - N.y) < 600) continue;
      let ok = true;
      for (const n of W.nodes) if (Math.hypot(n.x - x, n.y - y) < 300) { ok = false; break; }
      if (ok) return { x: x, y: y };
    }
    return null;
  };
  W.capCount = function (type) { let c = 0; for (const n of W.nodes) if (n.type === type && n.cap) c++; return c; };

  W.rollLeaf = function () { return roll(C.LEAVES); };
  W.rollMushroom = function () { return roll(C.MUSHROOMS); };

  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  W.addNode = function (type, sub, x, y, amount, max, cap) {
    const n = {
      id: W.nodeId++, type: type, sub: sub || null, x: x, y: y, amount: amount, max: max || amount, cap: !!cap,
      removed: false, marked: false, bob: Math.random() * 6
    };
    n.hr = C.HIT_R[n.sub || type];
    W.nodes.push(n);
    return n;
  };

  W.count = function (type) { let c = 0; for (const n of W.nodes) if (n.type === type) c++; return c; };

  // Создаёт один ресурс нужного типа
  W.spawnNode = function (type) {
    // один лист и орех лежат у красных муравьёв (захвачены), остальное — у нашего гнезда
    const wantCap = (type === 'leaf' && W.capCount('leaf') < 1) || (type === 'nut' && W.capCount('nut') < 1);
    let cap = false, p = null;
    if (wantCap) { p = W.randPointRed(); cap = !!p; }
    if (!p) p = W.randPoint();
    if (!p) return false;
    if (type === 'leaf') {
      const l = W.rollLeaf(), amt = randInt(l.min, l.max);
      W.addNode('leaf', l.id, p.x, p.y, amt, amt, cap);
    } else if (type === 'mushroom') {
      const m = W.rollMushroom(), amt = randInt(m.min, m.max);
      W.addNode('mushroom', m.id, p.x, p.y, amt, amt, cap);
    } else {
      const rg = C.AMOUNT[type], amt = randInt(rg[0], rg[1]);
      W.addNode(type, null, p.x, p.y, amt, amt, cap);
    }
    return true;
  };

  // Доводит число ресурсов до лимита (всего 2 листа, 1 орех, 1 гриб)
  W.fill = function (now) {
    for (const t in C.LIMITS) while (W.count(t) < C.LIMITS[t]) { if (!W.spawnNode(t)) break; }
  };

  // Забрать одну единицу. Ресурс исчезает, когда запас кончился
  W.take = function (n) {
    n.amount--;
    if (n.amount <= 0) W.removeNode(n);
  };

  W.removeNode = function (n) {
    n.removed = true;
    const i = W.nodes.indexOf(n);
    if (i >= 0) W.nodes.splice(i, 1);
    if (W.spawnT <= 0) W.spawnT = C.NODE_RESPAWN;
  };

  W.update = function (dt) {
    let missing = false;
    for (const t in C.LIMITS) if (W.count(t) < C.LIMITS[t]) { missing = true; break; }
    if (!missing) { W.spawnT = 0; return; }
    if (W.spawnT <= 0) W.spawnT = C.NODE_RESPAWN;
    W.spawnT -= dt;
    if (W.spawnT <= 0) W.fill();
  };
})(window.AWE);
