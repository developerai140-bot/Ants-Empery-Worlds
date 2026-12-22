(function (A) {
  'use strict';

  const C = A.C, W = A.World, E = A.Ent, N = C.NEST, D = A.Display;
  const TAU = Math.PI * 2;

  const canvas = document.getElementById('game');
  const g = canvas.getContext('2d', { alpha: false, desynchronized: true });
  const mini = document.getElementById('mini');
  const mg = mini.getContext('2d');

  const cam = A.cam = { x: N.x, y: N.y, z: 1, w: 800, h: 360, dpr: 1, vw: 800, vh: 360 };
  let groundPat = null, shapePath = null;
  let miniFrame = 0;

  function makeGround() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const t = c.getContext('2d');
    const R = A.mulberry(7);
    t.fillStyle = '#5d8c3a';
    t.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1100; i++) {
      t.fillStyle = R() < 0.5 ? 'rgba(36,86,30,.22)' : 'rgba(150,196,78,.16)';
      t.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 3);
    }
    t.lineWidth = 1;
    for (let i = 0; i < 160; i++) {
      const x = R() * 256, y = R() * 256, h = 3 + R() * 5;
      t.strokeStyle = R() < 0.5 ? 'rgba(34,80,28,.35)' : 'rgba(170,210,90,.3)';
      t.beginPath(); t.moveTo(x, y); t.lineTo(x + (R() - 0.5) * 3, y - h); t.stroke();
    }
    return g.createPattern(c, 'repeat');
  }

  function makeShape() {
    const p = new Path2D();
    W.poly.forEach(function (q, i) { if (i) p.lineTo(q.x, q.y); else p.moveTo(q.x, q.y); });
    p.closePath();
    return p;
  }

  A.resize = function () {
    D.layout();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = D.w, h = D.h;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    cam.dpr = dpr; cam.w = w; cam.h = h;
    cam.z = Math.max(0.9, Math.min(2.6, Math.min(w, h) / 340));
    cam.vw = w / cam.z; cam.vh = h / cam.z;
    const mw = w < 560 ? 104 : 124, mh = Math.round(mw * 0.75);
    mini.width = Math.round(mw * dpr); mini.height = Math.round(mh * dpr);
    mini.style.width = mw + 'px'; mini.style.height = mh + 'px';
  };

  // Камера жёстко следует за игроком: никакого сглаживания — значит, нет и «подёргиваний»
  A.updateCamera = function () {
    const P = A.inside ? E.inner : E.player;
    cam.x = P.x; cam.y = P.y;
  };

  // ---------- предметы ----------
  function leafPine(c) {                 // хвоинки сосны: два тонких острых «шила» из одной чешуйки
    for (let d = -1; d <= 1; d += 2) {
      c.fillStyle = d < 0 ? '#2b6a36' : '#3a8744';
      c.beginPath(); c.moveTo(-9, -1.1);
      c.quadraticCurveTo(0, d * 1.9 - 1.1, 10.5, d * 2.8);
      c.quadraticCurveTo(0, d * 1.9 + 1.2, -9, 1.1);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.4;
      c.beginPath(); c.moveTo(-8, d * 0.1); c.quadraticCurveTo(0, d * 1.7, 8.5, d * 2.4); c.stroke();
    }
    c.fillStyle = '#8a5a2e';
    c.beginPath(); c.ellipse(-9.4, 0, 1.7, 1.9, 0, 0, TAU); c.fill();
    c.fillStyle = '#b98a52';
    c.beginPath(); c.ellipse(-9.9, 0, 0.7, 1.1, 0, 0, TAU); c.fill();
  }

  function leafBirch(c) {                // берёза: яйцевидный лист, зубчатый край, вытянутый кончик
    c.strokeStyle = '#5d7a2c'; c.lineWidth = 0.9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-12, 0); c.lineTo(-7, 0); c.stroke();
    const N = 16, up = [], dn = [];
    for (let i = 0; i <= N; i++) {
      const x = i / N;
      let w = 6.4 * Math.pow(Math.sin(Math.PI * Math.pow(x, 0.62)), 0.85);
      if (x > 0.78) w *= 1 - (x - 0.78) * 0.9;
      const tooth = (i & 1) ? 1.14 : 0.88;
      up.push([-7 + x * 17, -w * tooth]); dn.push([-7 + x * 17, w * tooth]);
    }
    c.fillStyle = '#7cc04a';
    c.beginPath(); c.moveTo(up[0][0], 0);
    up.forEach(function (q) { c.lineTo(q[0], q[1]); });
    for (let i = N; i >= 0; i--) c.lineTo(dn[i][0], dn[i][1]);
    c.closePath(); c.fill();
    c.strokeStyle = '#4b8a2a'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-7, 0); c.lineTo(9.5, 0); c.stroke();
    c.lineWidth = 0.5;
    c.beginPath();
    for (let k = 0; k < 4; k++) { const x = -3 + k * 3.4; c.moveTo(x, 0); c.lineTo(x + 3, -3.6 + k * 0.5); c.moveTo(x, 0); c.lineTo(x + 3, 3.6 - k * 0.5); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.16)';
    c.beginPath(); c.ellipse(1, -2, 5, 1.3, 0, 0, TAU); c.fill();
  }

  function leafMaple(c) {                // клён: пальчато-лопастной лист, пять лопастей
    const tips = [[-76, 7.6], [-38, 10], [0, 11.4], [38, 10], [76, 7.6]];
    const P = function (deg, r) { const a = deg * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
    c.strokeStyle = '#8a4a1c'; c.lineWidth = 0.9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-2, 0); c.lineTo(-11, 0); c.stroke();
    const pts = [P(-135, 2.6), P(-97, 4.6)];
    tips.forEach(function (t, i) {
      pts.push(P(t[0], t[1]));
      if (i < tips.length - 1) pts.push(P((t[0] + tips[i + 1][0]) / 2, 5.6));
    });
    pts.push(P(97, 4.6), P(135, 2.6));
    c.fillStyle = '#d2672a';
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    pts.forEach(function (q) { c.lineTo(q[0], q[1]); });
    c.closePath(); c.fill();
    c.strokeStyle = '#9c3f14'; c.lineWidth = 0.6;
    c.beginPath();
    tips.forEach(function (t) { const q = P(t[0], t[1] * 0.92); c.moveTo(-1, 0); c.lineTo(q[0], q[1]); });
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.14)';
    c.beginPath(); c.ellipse(3, -2, 4, 1.2, -0.3, 0, TAU); c.fill();
  }

  // Мухомор: красная шляпка с белыми хлопьями, юбочное кольцо, клубневидное основание
  function mushAmanita(c) {
    c.fillStyle = '#ece3cb'; c.beginPath(); c.ellipse(0, 7.2, 3.9, 2.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#f2ead4'; c.beginPath(); c.moveTo(-2.1, -1); c.lineTo(-2.5, 7); c.lineTo(2.5, 7); c.lineTo(2.1, -1); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(0.7, -1, 1.4, 8);
    c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(0, 2.6, 4.2, 1.3, 0, 0, TAU); c.fill();           // кольцо
    c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(0, 3.2, 4, 0.9, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#f0e6c8'; c.beginPath(); c.ellipse(0, -0.6, 9.6, 1.6, 0, 0, Math.PI); c.fill();       // пластинки
    c.fillStyle = '#d0402e'; c.beginPath(); c.ellipse(0, -1, 10, 8, 0, Math.PI, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.ellipse(-3, -6, 4.5, 1.8, -0.3, 0, TAU); c.fill();
    c.fillStyle = '#fff';
    [[-5.2, -3.4, 1.3], [-1.2, -6.4, 1.5], [3.2, -5, 1.2], [5.8, -2.4, 1], [0.8, -2.2, 1.1], [-7, -1.4, 0.8], [2, -7.2, 0.8]].forEach(function (q) {
      c.beginPath(); c.arc(q[0], q[1], q[2], 0, TAU); c.fill();
    });
  }

  // Белый гриб: массивная бочонковидная ножка с сеточкой, бурая подушковидная шляпка со светлым краем
  function mushBoletus(c) {
    c.fillStyle = '#e8dbb8';
    c.beginPath(); c.moveTo(-3.2, -1); c.bezierCurveTo(-6.6, 2, -6.4, 7, -3.4, 8.2); c.lineTo(3.4, 8.2);
    c.bezierCurveTo(6.4, 7, 6.6, 2, 3.2, -1); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(3.6, 4, 2, 4.4, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.5;                                              // «сеточка»
    c.beginPath();
    for (let i = -2; i <= 2; i++) { c.moveTo(i * 1.4 - 1, -0.6); c.lineTo(i * 1.4 + 1, 2.8); c.moveTo(i * 1.4 + 1, -0.6); c.lineTo(i * 1.4 - 1, 2.8); }
    c.stroke();
    c.fillStyle = '#f2ead0'; c.beginPath(); c.ellipse(0, -0.6, 10.4, 1.6, 0, 0, Math.PI); c.fill();          // трубчатый слой
    c.fillStyle = '#a56b36'; c.beginPath(); c.ellipse(0, -1, 10.8, 8.2, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#c99a5c'; c.beginPath(); c.ellipse(-0.6, -2.2, 8.4, 5.8, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#dec28d'; c.beginPath(); c.ellipse(-1.2, -3.4, 5.2, 3.2, 0, Math.PI, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-3.5, -6.4, 3.8, 1.3, -0.3, 0, TAU); c.fill();
  }

  // Подосиновик: оранжево-красная шляпка, высокая ножка, покрытая тёмными чешуйками
  function mushLeccinum(c) {
    c.save(); c.translate(0, -1);
    c.fillStyle = '#ebe6d8'; c.beginPath(); c.moveTo(-2.1, -1); c.lineTo(-2.7, 10); c.lineTo(2.7, 10); c.lineTo(2.1, -1); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(0.6, -1, 1.5, 11);
    c.fillStyle = '#4a4440';
    for (let i = 0; i < 9; i++) {
      const y = i * 1.15 - 0.2, o = (i % 2) ? -0.9 : 0.8;
      c.fillRect(-1.6 + o, y, 1.1, 0.5); c.fillRect(0.5 + o * 0.5, y + 0.5, 1.1, 0.5);
    }
    c.fillStyle = '#e9e0c6'; c.beginPath(); c.ellipse(0, -0.6, 9.2, 1.5, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#bd4f24'; c.beginPath(); c.ellipse(0, -1, 9.6, 7.2, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#d4693a'; c.beginPath(); c.ellipse(-0.8, -2.4, 7.2, 4.8, 0, Math.PI, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(-3, -5.4, 3.6, 1.2, -0.3, 0, TAU); c.fill();
    c.restore();
  }

  // Личинка: белое сегментированное тельце
  function larvaShape(c, sz, soldier) {
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(1, sz * 0.55, sz * 1.0, sz * 0.42, 0, 0, TAU); c.fill();
    c.fillStyle = soldier ? '#f2dfa0' : '#efe6c8';
    c.beginPath(); c.ellipse(0, 0, sz, sz * 0.58, 0.25, 0, TAU); c.fill();
    c.fillStyle = soldier ? '#d9c070' : '#cdbf94';
    c.beginPath(); c.ellipse(sz * 0.78, sz * 0.12, sz * 0.3, sz * 0.28, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(110,90,50,.45)'; c.lineWidth = Math.max(0.6, sz * 0.07);
    for (let j = -2; j <= 1; j++) { c.beginPath(); c.moveTo(j * sz * 0.3, -sz * 0.5); c.lineTo(j * sz * 0.3 - 1, sz * 0.5); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-sz * 0.2, -sz * 0.25, sz * 0.5, sz * 0.14, 0.2, 0, TAU); c.fill();
  }

  function drawLarva(c, x, y, pr, soldier) {
    const sz = (soldier ? 11 : 8) + (soldier ? 8 : 6) * Math.max(0.15, Math.min(1, pr));
    c.save(); c.translate(x, y); larvaShape(c, sz, soldier);
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(-12, sz * 0.8 + 2, 24, 4);
    c.fillStyle = '#9be86a'; c.fillRect(-11, sz * 0.8 + 3, 22 * Math.max(0, Math.min(1, pr)), 2);
    c.restore();
  }

  function drawItem(c, t, x, y, s, sub) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (t === 'leaf') {
      c.rotate(0.6);
      if (sub === 'birch') leafBirch(c);
      else if (sub === 'maple') leafMaple(c);
      else leafPine(c);
    } else if (t === 'nut') {
      c.fillStyle = '#9a6a3a';
      c.beginPath(); c.ellipse(0, 1, 7.5, 8.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#6e4521';
      c.beginPath(); c.ellipse(0, -5, 7, 4, 0, Math.PI, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)';
      c.beginPath(); c.ellipse(-2.5, 2, 1.8, 3.4, 0, 0, TAU); c.fill();
    } else if (t === 'larva') {
      c.rotate(-0.3); larvaShape(c, sub === 'soldier' ? 11 : 9, sub === 'soldier');
    } else {
      if (sub === 'boletus') mushBoletus(c);
      else if (sub === 'leccinum') mushLeccinum(c);
      else mushAmanita(c);
    }
    c.restore();
  }

  // =====================================================================
  //  МОДЕЛИ МУРАВЬЁВ (вид сверху, муравей смотрит вправо, +x — вперёд)
  //  Голова · мезосома (грудь) · стебелёк · гастер (брюшко), 6 ног, усики
  // =====================================================================
  const PAL = {
    worker:  { body: '#1d1817', head: '#1d1817', leg: '#322927', mand: '#0d0a09', gloss: 'rgba(255,255,255,.15)' },
    soldier: { body: '#1b1514', head: '#221918', leg: '#2d2320', mand: '#0b0807', gloss: 'rgba(255,255,255,.15)' },
    queen:   { body: '#2a1e17', head: '#2f221b', leg: '#6a4630', mand: '#150e0a', gloss: 'rgba(255,255,255,.09)' }
  };

  function ell(c, x, y, rx, ry, col) {
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  }

  // Три пары ног: тазик → бедро → голень → лапка. Ходьба «треногой»
  function legs(c, col, lw, hipX, hw, L, anim, still) {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < 3; i++) {
        const ph = anim + (((i + (s > 0 ? 1 : 0)) & 1) ? Math.PI : 0);
        const sw = still ? 0 : Math.sin(ph), lift = still ? 0 : Math.max(0, Math.cos(ph));
        const dir = i === 0 ? 1 : (i === 1 ? 0.15 : -1), hx = hipX[i];
        const kx = hx + dir * 2.4 * L + sw * 0.8 * L, ky = s * (hw + 4.6 * L);
        const fx = hx + dir * 5.2 * L + sw * 2.4 * L, fy = s * (hw + 8.4 * L - lift * 1.1 * L);
        c.lineWidth = lw;
        c.beginPath(); c.moveTo(hx, s * hw); c.lineTo(kx, ky); c.stroke();
        c.lineWidth = lw * 0.78;
        c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, fy); c.lineTo(fx + dir * 1.1 * L, fy + s * 0.9 * L); c.stroke();
      }
    }
  }

  // Коленчатые усики: длинный скапус + изогнутый жгутик с булавой
  function antennae(c, col, ax, ay, scape, spread, wig, fl) {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let s = -1; s <= 1; s += 2) {
      const w = wig * s;
      const ex = ax + scape * 0.85, ey = s * (ay + scape * spread);
      c.lineWidth = 1.35;
      c.beginPath(); c.moveTo(ax, s * ay); c.lineTo(ex, ey); c.stroke();
      c.lineWidth = 1;
      const x1 = ex + fl * 0.36, y1 = ey + s * fl * 0.12 + w;
      const x2 = ex + fl * 0.7, y2 = ey - s * fl * 0.06 + w * 1.6;
      const x3 = ex + fl, y3 = ey - s * fl * 0.24 + w * 2;
      c.beginPath(); c.moveTo(ex, ey); c.lineTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.stroke();
      c.fillStyle = col; c.beginPath(); c.arc(x3, y3, 1, 0, TAU); c.fill();
      c.beginPath(); c.arc(ex, ey, 0.9, 0, TAU); c.fill();
    }
  }

  // Поперечные полоски тергитов на брюшке
  function bands(c, cx, rx, ry, n, col, lw) {
    c.strokeStyle = col; c.lineWidth = lw || 0.8; c.lineCap = 'round';
    for (let k = 1; k <= n; k++) {
      const x = cx - rx + 2 * rx * k / (n + 1);
      const h = ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) * ((x - cx) / rx)));
      c.beginPath(); c.moveTo(x, -h * 0.96); c.quadraticCurveTo(x - 0.9, 0, x, h * 0.96); c.stroke();
    }
  }

  function mandible(c, col, s, x0, y0, x1, y1, w) {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x0, s * y0); c.lineTo(x1, s * y1); c.lineTo(x0 + (x1 - x0) * 0.35, s * (y1 + w * 0.2)); c.closePath(); c.fill();
  }

  function modelWorker(c, p, anim, o) {
    const body = o.flash ? '#ffdcd5' : p.body;
    ell(c, 0.5, 2.2, 19, 7.5, 'rgba(0,0,0,.22)');
    legs(c, p.leg, 1.3, [3.8, 0.8, -2.2], 1.7, 1.0, anim, o.still);
    // гастер (брюшко)
    ell(c, -10.4, 0, 5.6, 4.1, body);
    bands(c, -10.4, 5.6, 4.1, 3, 'rgba(255,255,255,.08)');
    ell(c, -11, -1.5, 3.2, 1.1, p.gloss);
    ell(c, -16.2, 0, 0.8, 0.8, p.leg);
    // стебелёк
    ell(c, -4.9, 0, 1.4, 2.0, body);
    // мезосома: проподеум, мезонотум, пронотум
    ell(c, -2.4, 0, 2.5, 2.1, body);
    ell(c, 0.7, 0, 3.0, 2.6, body);
    ell(c, 3.8, 0, 2.6, 2.9, body);
    ell(c, 0.8, -1.2, 4.6, 0.9, p.gloss);
    // голова
    ell(c, 9.3, 0, 4.4, 3.9, body);
    ell(c, 9.0, -1.4, 2.8, 1.1, p.gloss);
    ell(c, 9.5, -3.3, 1.35, 1.0, '#0a0707'); ell(c, 9.5, 3.3, 1.35, 1.0, '#0a0707');
    ell(c, 9.1, -3.6, 0.4, 0.3, 'rgba(255,255,255,.55)'); ell(c, 9.1, 3.6, 0.4, 0.3, 'rgba(255,255,255,.55)');
    // жвалы
    const ty = o.carry ? 0.5 : 1.4;
    for (let s = -1; s <= 1; s += 2) mandible(c, p.mand, s, 12.4, 2.5, 16.4, ty, 1.6);
    antennae(c, p.leg, 12.2, 1.4, 4.8, 0.75, Math.sin(anim * 0.55) * 0.8, 5.5);
    if (o.carry) drawItem(c, o.carry, 16.5, 0, 0.9, o.sub);
  }

  function modelSoldier(c, p, anim, o) {
    const body = o.flash ? '#ffdcd5' : p.body, head = o.flash ? '#ffdcd5' : p.head;
    ell(c, 0.5, 2.6, 24, 9.5, 'rgba(0,0,0,.24)');
    legs(c, p.leg, 1.8, [4.8, 0.8, -3.0], 2.8, 1.2, anim, o.still);
    // гастер: крупный, с железами
    ell(c, -12.6, 0, 6.9, 5.1, body);
    bands(c, -12.6, 6.9, 5.1, 3, 'rgba(255,255,255,.08)', 0.9);
    ell(c, -13.4, -1.9, 3.8, 1.3, p.gloss);
    ell(c, -19.6, 0, 1, 1, p.leg);
    ell(c, -5.8, 0, 1.6, 2.3, body);
    // усиленная мезосома
    ell(c, -3.1, 0, 3.0, 2.8, body);
    ell(c, 0.8, 0, 3.7, 3.4, body);
    ell(c, 4.7, 0, 3.4, 4.1, body);
    ell(c, 1, -1.6, 5.2, 1.0, p.gloss);
    // голова: огромная, сердцевидная
    c.fillStyle = head;
    c.beginPath();
    c.moveTo(5.8, 0);
    c.bezierCurveTo(4.4, -2.5, 4.8, -6.8, 8.5, -7.4);
    c.bezierCurveTo(12, -7.7, 14.8, -5.1, 15.5, -2.2);
    c.lineTo(15.7, 2.2);
    c.bezierCurveTo(14.8, 5.1, 12, 7.7, 8.5, 7.4);
    c.bezierCurveTo(4.8, 6.8, 4.4, 2.5, 5.8, 0);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(6.6, 0); c.lineTo(14.2, 0); c.stroke();
    ell(c, 10.6, -3.4, 3.7, 1.2, p.gloss); ell(c, 10.6, 3.4, 3.7, 1.2, p.gloss);
    ell(c, 11.3, -6.0, 1.6, 1.2, '#0a0707'); ell(c, 11.3, 6.0, 1.6, 1.2, '#0a0707');
    ell(c, 10.8, -6.4, 0.45, 0.33, 'rgba(255,255,255,.55)'); ell(c, 10.8, 6.4, 0.45, 0.33, 'rgba(255,255,255,.55)');
    // мощные зубчатые мандибулы
    const gap = o.carry ? 0.2 : 0;
    for (let s = -1; s <= 1; s += 2) {
      c.fillStyle = p.mand;
      c.beginPath();
      c.moveTo(15, s * 3.7);
      c.quadraticCurveTo(20.6, s * (4.5 - gap), 23.2, s * 0.6);
      c.quadraticCurveTo(20, s * 1.9, 15.2, s * 1.4);
      c.closePath(); c.fill();
      for (let k = 0; k < 3; k++) {
        const tx = 21.4 - k * 1.9, ty = 1.1 + k * 0.2;
        c.beginPath(); c.moveTo(tx + 0.9, s * ty); c.lineTo(tx - 0.9, s * (ty + 0.1)); c.lineTo(tx - 0.1, s * (ty - 0.95)); c.closePath(); c.fill();
      }
    }
    antennae(c, p.leg, 14.2, 3.3, 5.0, 0.9, Math.sin(anim * 0.55) * 0.8, 6);
    if (o.carry) drawItem(c, o.carry, 25.5, 0, 0.9, o.sub);
  }

  function modelQueen(c, p, anim, o) {
    const body = p.body, head = p.head;
    ell(c, -9, 4, 44, 16, 'rgba(0,0,0,.24)');
    legs(c, p.leg, 2.3, [8.5, 2.5, -4.2], 6.0, 1.75, anim, o.still);
    // гастер: огромный, растянутый (физиогастрия), между тергитами светлые перепонки
    c.save();
    c.beginPath(); c.ellipse(-29.5, 0, 16.5, 10.8, 0, 0, TAU); c.clip();
    c.fillStyle = body; c.fillRect(-48, -12, 36, 24);
    c.strokeStyle = 'rgba(196,166,124,.62)'; c.lineWidth = 1.9; c.lineCap = 'round';
    for (let k = 1; k <= 6; k++) {
      const x = -46 + 33 * k / 7;
      c.beginPath(); c.moveTo(x, -11); c.quadraticCurveTo(x - 2, 0, x, 11); c.stroke();
    }
    c.fillStyle = 'rgba(214,196,160,.2)';          // бархатистый матовый отлив волосков
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399, r = Math.sqrt((i + 1) / 46);
      const hx = -29.5 + Math.cos(a) * 14.8 * r, hy = Math.sin(a) * 9.3 * r;
      c.fillRect(hx, hy, 1.7, 0.5);
    }
    c.restore();
    ell(c, -27, -4, 8.8, 2.2, p.gloss);
    ell(c, -46, 0, 1.2, 1.2, p.leg);
    // стебелёк: одна вертикальная чешуйка
    ell(c, -12.4, 0, 1.8, 3.8, body);
    // мезосома: массивная, с рубцами от крыльев
    ell(c, -9.0, 0, 3.2, 4.0, body);
    ell(c, -5.2, 0, 3.0, 5.0, body);
    ell(c, 2.6, 0, 7.6, 7.0, body);
    ell(c, 9.8, 0, 3.8, 5.2, body);
    c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-1, -5.2); c.lineTo(3.4, 0); c.lineTo(-1, 5.2); c.stroke();
    for (let s = -1; s <= 1; s += 2) { ell(c, 4.2, s * 6.9, 1.9, 1.2, '#a58b6a'); ell(c, -0.6, s * 7.0, 1.9, 1.2, '#a58b6a'); }
    ell(c, 2, -2.4, 6, 1.4, p.gloss);
    // маленькая округлая голова с тремя глазками на темени
    ell(c, 16.8, 0, 5.4, 5.0, head);
    ell(c, 16.4, -1.8, 3.4, 1.2, p.gloss);
    ell(c, 17.4, -4.7, 1.9, 1.4, '#0a0707'); ell(c, 17.4, 4.7, 1.9, 1.4, '#0a0707');
    c.fillStyle = '#d9c48a';
    c.beginPath(); c.arc(14.2, 0, 0.75, 0, TAU); c.arc(15, -1.6, 0.75, 0, TAU); c.arc(15, 1.6, 0.75, 0, TAU); c.fill();
    for (let s = -1; s <= 1; s += 2) mandible(c, p.mand, s, 20.4, 2.6, 25, 1.0, 1.4);
    antennae(c, p.leg, 21, 2.0, 6.4, 0.8, Math.sin(anim * 0.55) * 0.9, 7);
  }

  function drawAnt(c, x, y, ang, sc, kind, anim, o) {
    o = o || {};
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc, sc);
    const p = PAL[kind];
    if (kind === 'soldier') modelSoldier(c, p, anim, o);
    else if (kind === 'queen') modelQueen(c, p, anim, o);
    else modelWorker(c, p, anim, o);
    c.restore();
  }

  // Картинки для меню «Армия» и бестиария
  const PREV = {
    worker: { sc: 5.0, cx: 2.9 }, soldier: { sc: 4.1, cx: 2.7 }, queen: { sc: 2.7, cx: -6 },
    spider: { sc: 3.2, cx: -2.5 },
    'leaf:pine': { sc: 5.2, cx: 0 }, 'leaf:birch': { sc: 5.2, cx: 0 }, 'leaf:maple': { sc: 5.6, cx: 0 },
    nut: { sc: 6.5, cx: 0 }, 'mushroom:amanita': { sc: 6.4, cx: 0 }, 'mushroom:boletus': { sc: 6.2, cx: 0 }, 'mushroom:leccinum': { sc: 5.6, cx: 0 }
  };
  A.drawPreview = function (cv, kind, mul) {
    mul = mul || 1;
    const p = PREV[kind];
    if (!p) return;
    const c = cv.getContext('2d'), sc = p.sc * mul;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.save();
    c.translate(cv.width / 2 - p.cx * sc, cv.height / 2);
    if (kind === 'worker' || kind === 'soldier' || kind === 'queen') drawAnt(c, 0, 0, 0, sc, kind, 0, { still: true });
    else if (kind === 'spider') drawSpider(c, 0, 0, 0, sc, 0, false);
    else if (kind.indexOf('leaf:') === 0) { c.rotate(-0.35); drawItem(c, 'leaf', 0, 0, sc, kind.slice(5)); }
    else if (kind.indexOf('mushroom:') === 0) drawItem(c, 'mushroom', 0, 0, sc, kind.slice(9));
    else drawItem(c, kind, 0, 0, sc);
    c.restore();
  };
  A.drawAntPreview = A.drawPreview;

  // ---------- паук ----------
  function drawSpider(c, x, y, ang, sc, anim, flash) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc, sc);
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.beginPath(); c.ellipse(0, 3, 17, 11, 0, 0, TAU); c.fill();
    const col = flash ? '#ffd8d0' : '#4a4a52';
    c.strokeStyle = '#33333a'; c.lineWidth = 1.7; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i++) {
        const ph = anim * 1.2 + i * 1.6 + (side > 0 ? Math.PI : 0) + (i % 2) * 0.8;
        const sw = Math.sin(ph) * 3;
        const bx = 7 - i * 3.6;
        const spread = (i - 1.5) * 4.5;
        c.beginPath();
        c.moveTo(bx, side * 3);
        c.lineTo(bx + spread * 0.7 + sw * 0.4, side * 12);
        c.lineTo(bx + spread * 1.5 + sw, side * 19);
        c.stroke();
      }
    }
    c.fillStyle = col;
    c.beginPath(); c.ellipse(-8, 0, 10.5, 8.5, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(20,20,26,.45)';
    c.beginPath(); c.ellipse(-8, 0, 3, 6, 0, 0, TAU); c.fill();
    c.fillStyle = flash ? '#ffd8d0' : '#5c5c66';
    c.beginPath(); c.ellipse(4.5, 0, 6.8, 5.6, 0, 0, TAU); c.fill();
    c.fillStyle = '#d63a2c';
    c.beginPath(); c.arc(9, -2.2, 1.3, 0, TAU); c.arc(9, 2.2, 1.3, 0, TAU); c.arc(7.4, -3.6, 0.9, 0, TAU); c.arc(7.4, 3.6, 0.9, 0, TAU); c.fill();
    c.strokeStyle = '#26262c'; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(10.5, -1); c.lineTo(13, -1.8); c.moveTo(10.5, 1); c.lineTo(13, 1.8); c.stroke();
    c.restore();
  }

  function hpBar(x, y, w, v, col) {
    g.fillStyle = 'rgba(0,0,0,.55)';
    g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
    g.fillStyle = col;
    g.fillRect(x - w / 2, y, w * Math.max(0, v), 3);
  }

  // ---------- мир ----------
  function inView(x, y, m) {
    return Math.abs(x - cam.x) < cam.vw / 2 + m && Math.abs(y - cam.y) < cam.vh / 2 + m;
  }

  function pondPath(p) {
    if (!p.path) {
      p.path = new Path2D();
      p.pts.forEach(function (q, i) { if (i) p.path.lineTo(q.x, q.y); else p.path.moveTo(q.x, q.y); });
      p.path.closePath();
    }
    return p.path;
  }

  function drawGround(time) {
    const x0 = cam.x - cam.vw / 2, y0 = cam.y - cam.vh / 2, CE = C.CENTER;
    if (!groundPat) groundPat = makeGround();
    if (!shapePath) shapePath = makeShape();

    // остров окружён водой со всех сторон: пустоты за краем нет
    g.fillStyle = '#2b7a8e';
    g.fillRect(x0 - 4, y0 - 4, cam.vw + 8, cam.vh + 8);
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(120,205,220,.14)'; g.lineWidth = 320; g.stroke(shapePath);
    g.strokeStyle = 'rgba(120,205,220,.16)'; g.lineWidth = 200; g.stroke(shapePath);
    g.strokeStyle = 'rgba(150,220,230,.2)';  g.lineWidth = 110; g.stroke(shapePath);
    const k = (time * 0.12) % 1;                         // медленная волна от берега
    g.save();
    g.translate(CE.x, CE.y); g.scale(1.02 + k * 0.05, 1.02 + k * 0.05); g.translate(-CE.x, -CE.y);
    g.strokeStyle = 'rgba(255,255,255,' + (0.25 * (1 - k)) + ')'; g.lineWidth = 3; g.stroke(shapePath);
    g.restore();
    g.strokeStyle = '#cdbb86'; g.lineWidth = 64; g.stroke(shapePath);   // песчаный берег

    g.save();
    g.clip(shapePath);
    g.fillStyle = groundPat;               // заливаем только видимый кусок, а не всю карту
    g.fillRect(x0 - 2, y0 - 2, cam.vw + 4, cam.vh + 4);
    for (const p of W.patches) {
      if (Math.abs(p.x - cam.x) > cam.vw / 2 + 120 || Math.abs(p.y - cam.y) > cam.vh / 2 + 120) continue;
      g.fillStyle = 'rgba(112,82,46,.2)';
      g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.ry, p.a, 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(205,187,134,.5)'; g.lineWidth = 80; g.stroke(shapePath);
    g.strokeStyle = 'rgba(205,187,134,.95)'; g.lineWidth = 36; g.stroke(shapePath);
    g.restore();

    // водоёмы неправильной формы
    for (const p of W.ponds) {
      if (Math.abs(p.x - cam.x) > cam.vw / 2 + p.r + 40 || Math.abs(p.y - cam.y) > cam.vh / 2 + p.r + 40) continue;
      const path = pondPath(p);
      g.save(); g.translate(p.x, p.y);
      g.strokeStyle = '#cdbb86'; g.lineWidth = 28; g.stroke(path);
      g.fillStyle = '#2b7a8e'; g.fill(path);
      g.save(); g.scale(0.72, 0.72); g.fillStyle = '#3796aa'; g.fill(path); g.restore();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const q = ((time * 0.15 + i * 0.5) % 1);
        g.globalAlpha = 1 - q;
        g.save(); g.scale(0.25 + q * 0.6, 0.25 + q * 0.6); g.stroke(path); g.restore();
      }
      g.globalAlpha = 1;
      g.restore();
    }
  }

  function drawDecor() {
    g.lineCap = 'round';
    g.strokeStyle = '#2f6a2a'; g.lineWidth = 1.4;
    g.beginPath();
    for (const t of W.tufts) {
      if (!inView(t.x, t.y, 20)) continue;
      for (let i = -1; i <= 1; i++) {
        g.moveTo(t.x + i * 2.2 * t.s, t.y);
        g.lineTo(t.x + i * 4.2 * t.s + Math.cos(t.a) * 2, t.y - 8 * t.s);
      }
    }
    g.stroke();
    for (const f of W.flowers) {
      if (!inView(f.x, f.y, 10)) continue;
      g.fillStyle = f.c;
      g.beginPath(); g.arc(f.x, f.y, 2.6, 0, TAU); g.fill();
      g.fillStyle = '#d99a1f';
      g.beginPath(); g.arc(f.x, f.y, 1, 0, TAU); g.fill();
    }
    drawRocks();
  }

  // Камни: неправильные многоугольники с освещённой гранью, сколами и пятнами мха
  const ROCK_TONES = [['#7e7c75', '#9a988e'], ['#74726c', '#8f8d85'], ['#85817a', '#a29f95']];
  function drawRocks() {
    for (const r of W.rocks) {
      if (!inView(r.x, r.y, r.r * 2 + 30)) continue;
      if (!r.path) {
        r.path = new Path2D();
        r.pts.forEach(function (q, i) { if (i) r.path.lineTo(q.x, q.y); else r.path.moveTo(q.x, q.y); });
        r.path.closePath();
      }
      const t = ROCK_TONES[r.tone];
      g.save(); g.translate(r.x, r.y);
      g.save(); g.translate(r.r * 0.22, r.r * 0.34); g.fillStyle = 'rgba(0,0,0,.24)'; g.fill(r.path); g.restore();
      g.fillStyle = t[0]; g.fill(r.path);
      g.save(); g.translate(-r.r * 0.1, -r.r * 0.14); g.scale(0.74, 0.74); g.fillStyle = t[1]; g.fill(r.path); g.restore();
      g.save(); g.translate(-r.r * 0.26, -r.r * 0.3); g.scale(0.34, 0.34); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(r.path); g.restore();
      g.strokeStyle = 'rgba(30,28,24,.38)'; g.lineWidth = 1.3; g.lineCap = 'round';
      g.beginPath();
      for (const f of r.facets) { g.moveTo(f[0], f[1]); g.lineTo(f[2], f[3]); }
      g.stroke();
      for (const sp of r.spots) {
        g.fillStyle = sp.moss ? 'rgba(70,112,45,.6)' : 'rgba(0,0,0,.2)';
        g.beginPath(); g.arc(sp.x, sp.y, sp.r, 0, TAU); g.fill();
      }
      g.strokeStyle = 'rgba(35,33,29,.85)'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke(r.path);
      g.restore();
    }
  }

  function drawNest() {
    // зона безопасности вокруг гнезда теперь невидима — рисуем только сам холм
    const grad = g.createRadialGradient(N.x - 8, N.y - 10, 6, N.x, N.y, N.r + 26);
    grad.addColorStop(0, '#9a6a3c'); grad.addColorStop(0.7, '#6f4826'); grad.addColorStop(1, '#4b2f18');
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.beginPath(); g.ellipse(N.x + 4, N.y + 8, N.r + 28, N.r + 20, 0, 0, TAU); g.fill();
    g.fillStyle = grad;
    g.beginPath(); g.arc(N.x, N.y, N.r + 24, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(40,24,10,.45)'; g.lineWidth = 2;
    for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(N.x, N.y, N.r + 24 - i * 9, 0, TAU); g.stroke(); }
    g.fillStyle = '#1b0f07';
    g.beginPath(); g.ellipse(N.x, N.y, 20, 15, 0, 0, TAU); g.fill();
    g.fillStyle = '#2b190c';
    g.beginPath(); g.ellipse(N.x - 2, N.y - 2, 13, 9, 0, 0, TAU); g.fill();
    g.fillStyle = '#85582f';
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.3, r = N.r + 4 + (i % 3) * 5;
      g.beginPath(); g.arc(N.x + Math.cos(a) * r, N.y + Math.sin(a) * r, 3 + (i % 2) * 2, 0, TAU); g.fill();
    }
  }

  function drawNodes(time) {
    const S = C.ITEM_SCALE, P = E.player;
    for (const n of W.nodes) {
      if (!inView(n.x, n.y, 60)) continue;
      const bob = Math.sin(time * 2 + n.bob) * 0.8;
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.beginPath(); g.ellipse(n.x, n.y + 7 * S * 0.8, 8 * S, 3.2 * S, 0, 0, TAU); g.fill();
      drawItem(g, n.type, n.x, n.y + bob, S, n.sub);
    }
    // сколько раз ещё можно добыть — показываем, только когда игрок касается ресурса
    if (P.near && !P.carry) {
      const n = P.near;
      g.textAlign = 'center'; g.font = 'bold 13px system-ui, sans-serif';
      g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.6)'; g.fillStyle = '#fff3b0';
      const txt = '×' + n.amount;
      g.strokeText(txt, n.x, n.y - n.hr - 10); g.fillText(txt, n.x, n.y - n.hr - 10);
    }
  }

  function drawFx() {
    g.textAlign = 'center';
    g.font = 'bold 13px system-ui, sans-serif';
    for (const f of E.fx) {
      if (f.inn) continue;
      const k = f.t / f.life;
      g.globalAlpha = 1 - k * k;
      g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.55)';
      g.strokeText(f.text, f.x, f.y - k * 26);
      g.fillStyle = f.col;
      g.fillText(f.text, f.x, f.y - k * 26);
    }
    g.globalAlpha = 1;
  }

  function drawNight() {
    if (A.night < 0.02) return;
    const P = E.player;
    g.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
    const sx = (P.x - (cam.x - cam.vw / 2)) * cam.z, sy = (P.y - (cam.y - cam.vh / 2)) * cam.z;
    const a = A.night * 0.55;
    const gr = g.createRadialGradient(sx, sy, 70 * cam.z, sx, sy, 340 * cam.z);
    gr.addColorStop(0, 'rgba(8,14,46,' + (a * 0.35) + ')');
    gr.addColorStop(1, 'rgba(8,14,46,' + a + ')');
    g.fillStyle = gr;
    g.fillRect(0, 0, cam.w, cam.h);
  }

  // Общая прорисовка карты: остров, водоёмы, гнездо, ресурсы, муравьи, паук, игрок.
  // Контекст уже настроен так, что 1 единица = 1 единица мира; k — масштаб в пикселях, dpr — плотность
  function mapContent(c, k, dpr) {
    const px = function (v) { return v * dpr / k; };
    c.fillStyle = '#3d5f27';
    c.beginPath();
    W.poly.forEach(function (q, i) { if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
    c.closePath(); c.fill();
    c.strokeStyle = '#cdbb86'; c.lineWidth = px(2); c.lineJoin = 'round'; c.stroke();
    c.fillStyle = '#2b7a8e';
    for (const p of W.ponds) {
      c.beginPath();
      p.pts.forEach(function (q, i) { if (i) c.lineTo(p.x + q.x, p.y + q.y); else c.moveTo(p.x + q.x, p.y + q.y); });
      c.closePath(); c.fill();
    }
    c.fillStyle = '#7a8078';
    for (const r of W.rocks) { c.beginPath(); c.arc(r.x, r.y, px(1.6), 0, TAU); c.fill(); }
    c.fillStyle = '#7a5230'; c.strokeStyle = '#2a1a0c'; c.lineWidth = px(1);
    c.beginPath(); c.arc(N.x, N.y, px(5.5), 0, TAU); c.fill(); c.stroke();
    for (const n of W.nodes) {                                   // ресурсы — те же модельки, что и на поле
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(n.x, n.y, px(5.4), 0, TAU); c.fill();
      drawItem(c, n.type, n.x, n.y, px(0.5), n.sub);
    }
    for (const a of E.ants) {                                    // муравьи остаются точками
      if (a.loc === 'in') continue;
      c.fillStyle = a.kind === 'soldier' ? '#ff8a5c' : '#101010';
      c.beginPath(); c.arc(a.x, a.y, px(2), 0, TAU); c.fill();
    }
    for (const sp of E.spiders) drawSpider(c, sp.x, sp.y, sp.ang, px(0.3), sp.anim, false);      // существа — модельки
    const P = E.player;
    c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = px(1.3);
    c.beginPath(); c.arc(P.x, P.y, px(4.2), 0, TAU); c.fill(); c.stroke();
  }

  // Миникарта: небольшой участок вокруг игрока (внутри муравейника — схема подземелья)
  const MINI_VIEW = 1300;
  function drawMini() {
    const w = mini.width, h = mini.height, dpr = cam.dpr;
    if (A.inside) A.Inside.drawMini(mg, w, h, dpr);
    else {
      const k = w / MINI_VIEW, P = E.player;
      mg.setTransform(1, 0, 0, 1, 0, 0);
      mg.fillStyle = '#2b7a8e'; mg.fillRect(0, 0, w, h);
      mg.setTransform(k, 0, 0, k, w / 2 - P.x * k, h / 2 - P.y * k);
      mapContent(mg, k, dpr);
    }
    mg.setTransform(1, 0, 0, 1, 0, 0);
    if (!A.inside) {
      mg.font = 'bold ' + Math.round(12 * dpr) + 'px system-ui, sans-serif'; mg.textAlign = 'right';
      mg.lineWidth = 3 * dpr; mg.strokeStyle = 'rgba(0,0,0,.7)'; mg.fillStyle = '#fff';
      mg.strokeText('\u2922', w - 5 * dpr, h - 5 * dpr); mg.fillText('\u2922', w - 5 * dpr, h - 5 * dpr);   // значок «развернуть»
    }
  }

  // Полная карта (открывается по нажатию на миникарту)
  A.drawBigMap = function (cv) {
    const c = cv.getContext('2d'), bb = W.bb, k = cv.width / (bb.x1 - bb.x0), dpr = Math.min(2, window.devicePixelRatio || 1);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#2b7a8e'; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(k, 0, 0, k, -bb.x0 * k, -bb.y0 * k);
    mapContent(c, k, dpr * 1.6);
  };

  A.fade = 0;

  A.render = function (time) {
    if (A.inside) {
      A.Inside.render(time);
      miniFrame++;
      if (miniFrame % 4 === 0) drawMini();
      drawFade();
      return;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#17110a';
    g.fillRect(0, 0, canvas.width, canvas.height);

    // сдвиг камеры округляем до целого пикселя экрана — картинка не «дрожит»
    const s = cam.dpr * cam.z;
    g.setTransform(s, 0, 0, s, Math.round(-(cam.x - cam.vw / 2) * s), Math.round(-(cam.y - cam.vh / 2) * s));

    drawGround(time);
    drawDecor();
    drawNest();
    drawNodes(time);

    for (const a of E.ants) {
      if (a.loc === 'in' || !inView(a.x, a.y, 40)) continue;
      const sol = a.kind === 'soldier';
      drawAnt(g, a.x, a.y, a.ang, sol ? 0.95 : 0.85, a.kind, a.anim, { carry: a.carry, sub: a.carrySub, flash: a.flash > 0, still: false });
      if (a.hp < a.maxhp) hpBar(a.x, a.y - (sol ? 17 : 13), sol ? 20 : 15, a.hp / a.maxhp, '#ff8a5c');
    }

    for (const sp of E.spiders) {
      if (!inView(sp.x, sp.y, 50)) continue;
      drawSpider(g, sp.x, sp.y, sp.ang, 1.45, sp.anim, sp.flash > 0);
      if (sp.hp < sp.maxhp) hpBar(sp.x, sp.y - 34, 30, sp.hp / sp.maxhp, '#ff5a4a');
      if (sp.state === 'chase') {
        g.textAlign = 'center';
        g.font = 'bold 20px system-ui, sans-serif';
        g.lineWidth = 4; g.strokeStyle = '#000'; g.fillStyle = '#ff3b30';
        g.strokeText('!', sp.x, sp.y - 42); g.fillText('!', sp.x, sp.y - 42);
      }
    }

    // игрок — точно такого же размера и вида, как рабочий муравей
    const P = E.player;
    drawAnt(g, P.x, P.y, P.ang, 0.85, 'worker', P.anim, { carry: P.carry, sub: P.carrySub, flash: P.flash > 0, still: !P.moving });
    if (P.hp < P.maxhp) hpBar(P.x, P.y - 16, 22, P.hp / P.maxhp, '#6fe36a');
    if (P.gnode && P.gather > 0) hpBar(P.x, P.y - (P.hp < P.maxhp ? 24 : 16), 22, P.gather, '#ffd56b');   // полоска сбора

    drawFx();
    drawNight();

    miniFrame++;
    if (miniFrame % 4 === 0) drawMini();
    drawFade();
  };

  function drawFade() {
    if (A.fade <= 0) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = 'rgba(0,0,0,' + Math.min(1, A.fade * 2.5) + ')';
    g.fillRect(0, 0, canvas.width, canvas.height);
  }

  A.gfx = { g: g, cam: cam, canvas: canvas, drawAnt: drawAnt, drawItem: drawItem, drawSpider: drawSpider, drawLarva: drawLarva };
})(window.AWE);
