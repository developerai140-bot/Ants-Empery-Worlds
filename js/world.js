(function (A) {
  'use strict';

  const C = A.C, N = C.NEST;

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
    ponds: C.PONDS,
    rocks: [],
    tufts: [],
    flowers: [],
    patches: [],
    nodes: [],
    nodeId: 1,
    spawnT: 0
  };

  // ---- форма мира: многоугольник по краю + габаритный прямоугольник ----
  const S = C.SHAPE, CE = C.CENTER, TAU = Math.PI * 2;
  W.poly = [];
  W.bb = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
  (function () {
    const n = 240;
    for (let i = 0; i < n; i++) {
      const t = i / n * TAU, r = A.shapeR(t);
      const x = CE.x + Math.cos(t) * S.sx * r, y = CE.y + Math.sin(t) * S.sy * r;
      W.poly.push({ x: x, y: y });
      W.bb.x0 = Math.min(W.bb.x0, x); W.bb.x1 = Math.max(W.bb.x1, x);
      W.bb.y0 = Math.min(W.bb.y0, y); W.bb.y1 = Math.max(W.bb.y1, y);
    }
    W.bb.x0 -= 40; W.bb.y0 -= 40; W.bb.x1 += 40; W.bb.y1 += 40;
  })();

  // расстояние от центра до края карты вдоль луча (dx, dy)
  W.edge = function (dx, dy) {
    const t = Math.atan2(dy / S.sy, dx / S.sx);
    return Math.hypot(S.sx * Math.cos(t), S.sy * Math.sin(t)) * A.shapeR(t);
  };

  function nearWater(x, y, pad) {
    for (const p of W.ponds) if (Math.hypot(x - p.x, y - p.y) < p.r + pad) return true;
    return false;
  }

  // Препятствие ли точка (вода, камень, край карты)
  W.blocked = function (x, y, pad) {
    pad = pad || 0;
    const ex = x - CE.x, ey = y - CE.y;
    if (Math.hypot(ex, ey) > W.edge(ex, ey) - 14 - pad) return true;
    for (const p of W.ponds) if (Math.hypot(x - p.x, y - p.y) < p.r + pad) return true;
    for (const r of W.rocks) if (Math.hypot(x - r.x, y - r.y) < r.r + pad) return true;
    return false;
  };

  // Выталкиваем существо из воды, камней и за границу карты
  W.collide = function (e, rad) {
    for (const p of W.ponds) {
      let dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      const min = p.r + rad;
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

  W.init = function () {
    const R = mulberry(20261221);
    W.rocks.length = 0; W.tufts.length = 0; W.flowers.length = 0; W.patches.length = 0; W.nodes.length = 0;

    // камни
    const bw = W.bb.x1 - W.bb.x0, bh = W.bb.y1 - W.bb.y0;
    const rx = function () { return W.bb.x0 + R() * bw; }, ry = function () { return W.bb.y0 + R() * bh; };
    for (let i = 0, tries = 0; i < 56 && tries < 1500; tries++) {
      const r = 12 + R() * 16, x = rx(), y = ry();
      if (W.blocked(x, y, r + 30)) continue;
      if (Math.hypot(x - N.x, y - N.y) < 280) continue;
      if (nearWater(x, y, r + 24)) continue;
      let ok = true;
      for (const o of W.rocks) if (Math.hypot(x - o.x, y - o.y) < o.r + r + 20) { ok = false; break; }
      if (!ok) continue;
      W.rocks.push({ x: x, y: y, r: r, s: R() * 6 });
      i++;
    }
    // земляные пятна, трава, цветы
    for (let i = 0; i < 110; i++) {
      const x = rx(), y = ry();
      if (W.blocked(x, y, 0) || nearWater(x, y, 20)) continue;
      W.patches.push({ x: x, y: y, rx: 30 + R() * 70, ry: 20 + R() * 50, a: R() * 3.14 });
    }
    for (let i = 0; i < 1700; i++) {
      const x = rx(), y = ry();
      if (W.blocked(x, y, -6) || nearWater(x, y, 10)) continue;
      W.tufts.push({ x: x, y: y, s: 0.7 + R() * 0.9, a: R() * 6.28 });
    }
    for (let i = 0; i < 260; i++) {
      const x = rx(), y = ry();
      if (W.blocked(x, y, 0) || nearWater(x, y, 10) || Math.hypot(x - N.x, y - N.y) < 80) continue;
      const cols = ['#f4e36b', '#f3f0e6', '#e98aa3', '#b99af0'];
      W.flowers.push({ x: x, y: y, c: cols[Math.floor(R() * cols.length)] });
    }

    W.nodeId = 1;
    for (let i = 0; i < C.NODE_TARGET; i++) W.spawnNode();
  };

  // Ресурсы появляются недалеко от гнезда, но не вплотную
  W.randPoint = function () {
    for (let i = 0; i < 80; i++) {
      const a = Math.random() * 6.2832;
      const r = 230 + Math.pow(Math.random(), 1.3) * 1300;
      const x = N.x + Math.cos(a) * r, y = N.y + Math.sin(a) * r;
      if (W.blocked(x, y, 30)) continue;
      return { x: x, y: y };
    }
    return null;
  };

  W.addNode = function (type, x, y) {
    const n = { id: W.nodeId++, type: type, x: x, y: y, claimed: null, removed: false, bob: Math.random() * 6 };
    W.nodes.push(n);
    return n;
  };

  W.spawnNode = function () {
    const p = W.randPoint();
    if (!p) return;
    const r = Math.random();
    W.addNode(r < 0.52 ? 'leaf' : (r < 0.86 ? 'nut' : 'mushroom'), p.x, p.y);
  };

  W.removeNode = function (n) {
    n.removed = true;
    const i = W.nodes.indexOf(n);
    if (i >= 0) W.nodes.splice(i, 1);
  };

  W.update = function (dt) {
    W.spawnT -= dt;
    if (W.nodes.length < C.NODE_TARGET && W.spawnT <= 0) {
      W.spawnNode();
      W.spawnT = 1.2;
    }
  };
})(window.AWE);
