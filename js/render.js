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
  let miniFrame = 0, miniK = 1;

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
    const bb = W.bb, mw = w < 560 ? 96 : 120, mh = Math.round(mw * (bb.y1 - bb.y0) / (bb.x1 - bb.x0));
    mini.width = Math.round(mw * dpr); mini.height = Math.round(mh * dpr);
    mini.style.width = mw + 'px'; mini.style.height = mh + 'px';
    miniK = mini.width / (bb.x1 - bb.x0);
  };

  // Камера жёстко следует за игроком: никакого сглаживания — значит, нет и «подёргиваний»
  A.updateCamera = function () {
    const P = E.player, bb = W.bb;
    const x0 = bb.x0 + cam.vw / 2, x1 = bb.x1 - cam.vw / 2, y0 = bb.y0 + cam.vh / 2, y1 = bb.y1 - cam.vh / 2;
    cam.x = x0 < x1 ? Math.max(x0, Math.min(x1, P.x)) : (bb.x0 + bb.x1) / 2;
    cam.y = y0 < y1 ? Math.max(y0, Math.min(y1, P.y)) : (bb.y0 + bb.y1) / 2;
  };

  // ---------- предметы ----------
  function drawItem(c, t, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (t === 'leaf') {
      c.rotate(0.6);
      c.fillStyle = '#3f9a3a';
      c.beginPath(); c.ellipse(0, 0, 10, 5.5, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.18)';
      c.beginPath(); c.ellipse(-1, -1.5, 7, 2, 0, 0, TAU); c.fill();
      c.strokeStyle = '#1f6a25'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-10, 0); c.lineTo(10, 0); c.stroke();
      c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(-3, 0); c.lineTo(0, -3); c.moveTo(1, 0); c.lineTo(4, -3); c.moveTo(-3, 0); c.lineTo(0, 3); c.moveTo(1, 0); c.lineTo(4, 3); c.stroke();
    } else if (t === 'nut') {
      c.fillStyle = '#9a6a3a';
      c.beginPath(); c.ellipse(0, 1, 7.5, 8.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#6e4521';
      c.beginPath(); c.ellipse(0, -5, 7, 4, 0, Math.PI, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)';
      c.beginPath(); c.ellipse(-2.5, 2, 1.8, 3.4, 0, 0, TAU); c.fill();
    } else {
      c.fillStyle = '#e8dcc0';
      c.fillRect(-2.4, -1, 4.8, 8);
      c.fillStyle = '#d0402e';
      c.beginPath(); c.ellipse(0, -1, 9, 7, 0, Math.PI, TAU); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(-3.5, -4.5, 1.4, 0, TAU); c.arc(2.5, -6, 1.2, 0, TAU); c.arc(4.5, -2.8, 1, 0, TAU); c.fill();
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
    ell(c, -10.8, 0, 7.4, 5.4, body);
    bands(c, -10.8, 7.4, 5.4, 4, 'rgba(255,255,255,.08)');
    ell(c, -11.6, -1.9, 4.3, 1.5, p.gloss);
    ell(c, -18, 0, 0.9, 0.9, p.leg);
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
    if (o.carry) drawItem(c, o.carry, 16.5, 0, 0.9);
  }

  function modelSoldier(c, p, anim, o) {
    const body = o.flash ? '#ffdcd5' : p.body, head = o.flash ? '#ffdcd5' : p.head;
    ell(c, 0.5, 2.6, 24, 9.5, 'rgba(0,0,0,.24)');
    legs(c, p.leg, 1.8, [4.8, 0.8, -3.0], 2.8, 1.2, anim, o.still);
    // гастер: крупный, с железами
    ell(c, -13, 0, 8.9, 6.6, body);
    bands(c, -13, 8.9, 6.6, 4, 'rgba(255,255,255,.08)', 0.9);
    ell(c, -14, -2.3, 5, 1.7, p.gloss);
    ell(c, -22.2, 0, 1.1, 1.1, p.leg);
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
    if (o.carry) drawItem(c, o.carry, 25.5, 0, 0.9);
  }

  function modelQueen(c, p, anim, o) {
    const body = p.body, head = p.head;
    ell(c, -9, 4, 44, 16, 'rgba(0,0,0,.24)');
    legs(c, p.leg, 2.3, [8.5, 2.5, -4.2], 6.0, 1.75, anim, o.still);
    // гастер: огромный, растянутый (физиогастрия), между тергитами светлые перепонки
    c.save();
    c.beginPath(); c.ellipse(-31.5, 0, 19.5, 12.8, 0, 0, TAU); c.clip();
    c.fillStyle = body; c.fillRect(-52, -14, 42, 28);
    c.strokeStyle = 'rgba(196,166,124,.62)'; c.lineWidth = 1.9; c.lineCap = 'round';
    for (let k = 1; k <= 6; k++) {
      const x = -51 + 39 * k / 7;
      c.beginPath(); c.moveTo(x, -13); c.quadraticCurveTo(x - 2.2, 0, x, 13); c.stroke();
    }
    c.fillStyle = 'rgba(214,196,160,.2)';          // бархатистый матовый отлив волосков
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399, r = Math.sqrt((i + 1) / 46);
      const hx = -31.5 + Math.cos(a) * 17.5 * r, hy = Math.sin(a) * 11 * r;
      c.fillRect(hx, hy, 1.7, 0.5);
    }
    c.restore();
    ell(c, -29, -4.8, 10.5, 2.6, p.gloss);
    ell(c, -51, 0, 1.3, 1.3, p.leg);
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

  // Картинка муравья для меню «Армия»
  const PREV = { worker: { sc: 5.0, cx: 1.8 }, soldier: { sc: 4.1, cx: 1.5 }, queen: { sc: 2.6, cx: -8.5 } };
  A.drawAntPreview = function (cv, kind, mul) {
    mul = mul || 1;
    const c = cv.getContext('2d'), p = { sc: PREV[kind].sc * mul, cx: PREV[kind].cx };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.save();
    c.translate(cv.width / 2 - p.cx * p.sc, cv.height / 2);
    drawAnt(c, 0, 0, 0, p.sc, kind, 0, { still: true });
    c.restore();
  };

  // ---------- паук ----------
  function drawSpider(s) {
    g.save(); g.translate(s.x, s.y); g.rotate(s.ang); g.scale(1.45, 1.45);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath(); g.ellipse(0, 3, 17, 11, 0, 0, TAU); g.fill();
    const col = s.flash > 0 ? '#ffd8d0' : '#4a4a52';
    g.strokeStyle = '#33333a'; g.lineWidth = 1.7; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i++) {
        const ph = s.anim * 1.2 + i * 1.6 + (side > 0 ? Math.PI : 0) + (i % 2) * 0.8;
        const sw = Math.sin(ph) * 3;
        const bx = 7 - i * 3.6;
        const spread = (i - 1.5) * 4.5;
        g.beginPath();
        g.moveTo(bx, side * 3);
        g.lineTo(bx + spread * 0.7 + sw * 0.4, side * 12);
        g.lineTo(bx + spread * 1.5 + sw, side * 19);
        g.stroke();
      }
    }
    g.fillStyle = col;
    g.beginPath(); g.ellipse(-8, 0, 10.5, 8.5, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(20,20,26,.45)';
    g.beginPath(); g.ellipse(-8, 0, 3, 6, 0, 0, TAU); g.fill();
    g.fillStyle = s.flash > 0 ? '#ffd8d0' : '#5c5c66';
    g.beginPath(); g.ellipse(4.5, 0, 6.8, 5.6, 0, 0, TAU); g.fill();
    g.fillStyle = '#d63a2c';
    g.beginPath(); g.arc(9, -2.2, 1.3, 0, TAU); g.arc(9, 2.2, 1.3, 0, TAU); g.arc(7.4, -3.6, 0.9, 0, TAU); g.arc(7.4, 3.6, 0.9, 0, TAU); g.fill();
    g.strokeStyle = '#26262c'; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(10.5, -1); g.lineTo(13, -1.8); g.moveTo(10.5, 1); g.lineTo(13, 1.8); g.stroke();
    g.restore();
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

  function drawGround(time) {
    const x0 = cam.x - cam.vw / 2, y0 = cam.y - cam.vh / 2;
    if (!groundPat) groundPat = makeGround();
    if (!shapePath) shapePath = makeShape();

    // за краем карты — тёмная земля, по границе — бровка
    g.fillStyle = '#17110a';
    g.fillRect(x0 - 4, y0 - 4, cam.vw + 8, cam.vh + 8);
    g.lineJoin = 'round';
    g.strokeStyle = '#3b2a1a'; g.lineWidth = 44;
    g.stroke(shapePath);

    g.save();
    g.clip(shapePath);
    g.fillStyle = groundPat;               // заливаем только видимый кусок, а не всю карту
    g.fillRect(x0 - 2, y0 - 2, cam.vw + 4, cam.vh + 4);
    for (const p of W.patches) {
      if (Math.abs(p.x - cam.x) > cam.vw / 2 + 120 || Math.abs(p.y - cam.y) > cam.vh / 2 + 120) continue;
      g.fillStyle = 'rgba(112,82,46,.2)';
      g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.ry, p.a, 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,.24)'; g.lineWidth = 12;
    g.stroke(shapePath);
    g.restore();

    // пруды
    for (const p of W.ponds) {
      if (Math.abs(p.x - cam.x) > cam.vw / 2 + p.r + 40 || Math.abs(p.y - cam.y) > cam.vh / 2 + p.r + 40) continue;
      g.fillStyle = '#c4b27a';
      g.beginPath(); g.arc(p.x, p.y, p.r + 12, 0, TAU); g.fill();
      g.fillStyle = '#2c7b8f';
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
      g.fillStyle = '#3796aa';
      g.beginPath(); g.arc(p.x - p.r * 0.1, p.y - p.r * 0.1, p.r * 0.72, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const k = ((time * 0.15 + i * 0.5) % 1);
        g.globalAlpha = 1 - k;
        g.beginPath(); g.arc(p.x + p.r * 0.1, p.y + p.r * 0.05, p.r * (0.2 + k * 0.6), 0, TAU); g.stroke();
      }
      g.globalAlpha = 1;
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
    for (const r of W.rocks) {
      if (!inView(r.x, r.y, r.r + 20)) continue;
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.beginPath(); g.ellipse(r.x + 3, r.y + 5, r.r, r.r * 0.8, 0, 0, TAU); g.fill();
      g.fillStyle = '#8b8a84';
      g.beginPath(); g.arc(r.x, r.y, r.r, 0, TAU); g.fill();
      g.fillStyle = '#a7a69e';
      g.beginPath(); g.arc(r.x - r.r * 0.2, r.y - r.r * 0.25, r.r * 0.62, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.2)';
      g.beginPath(); g.arc(r.x - r.r * 0.35, r.y - r.r * 0.4, r.r * 0.22, 0, TAU); g.fill();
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
      if (!inView(n.x, n.y, 40)) continue;
      const bob = Math.sin(time * 2 + n.bob) * 0.8;
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.beginPath(); g.ellipse(n.x, n.y + 7 * S * 0.8, 8 * S, 3.2 * S, 0, 0, TAU); g.fill();
      drawItem(g, n.type, n.x, n.y + bob, S);
    }
    // подсветка еды, которую можно собрать
    if (P.near && !P.carry) {
      const n = P.near, k = 0.5 + 0.5 * Math.sin(time * 6);
      g.strokeStyle = 'rgba(255,240,170,' + (0.45 + 0.4 * k) + ')'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(n.x, n.y, 24 + k * 3, 0, TAU); g.stroke();
    }
  }

  function drawFx() {
    g.textAlign = 'center';
    g.font = 'bold 13px system-ui, sans-serif';
    for (const f of E.fx) {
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

  function drawMini() {
    const bb = W.bb, k = miniK, ox = bb.x0, oy = bb.y0;
    mg.setTransform(1, 0, 0, 1, 0, 0);
    mg.clearRect(0, 0, mini.width, mini.height);
    mg.fillStyle = '#3d5f27';
    mg.beginPath();
    W.poly.forEach(function (q, i) { const x = (q.x - ox) * k, y = (q.y - oy) * k; if (i) mg.lineTo(x, y); else mg.moveTo(x, y); });
    mg.closePath(); mg.fill();
    mg.strokeStyle = '#6b4a2a'; mg.lineWidth = 1.5 * cam.dpr; mg.stroke();
    mg.fillStyle = '#2f8aa0';
    for (const p of W.ponds) { mg.beginPath(); mg.arc((p.x - ox) * k, (p.y - oy) * k, p.r * k, 0, TAU); mg.fill(); }
    mg.fillStyle = '#7a5230';
    mg.beginPath(); mg.arc((N.x - ox) * k, (N.y - oy) * k, 5 * cam.dpr, 0, TAU); mg.fill();
    const cols = { leaf: '#8be36a', nut: '#d9a066', mushroom: '#ff6b57' };
    for (const n of W.nodes) { mg.fillStyle = cols[n.type]; mg.fillRect((n.x - ox) * k - 1, (n.y - oy) * k - 1, 2 * cam.dpr, 2 * cam.dpr); }
    for (const a of E.ants) {
      mg.fillStyle = a.kind === 'soldier' ? '#ff8a5c' : '#101010';
      mg.beginPath(); mg.arc((a.x - ox) * k, (a.y - oy) * k, 1.8 * cam.dpr, 0, TAU); mg.fill();
    }
    mg.fillStyle = '#c9c9d4';
    for (const s of E.spiders) { if (s.state === 'dead') continue; mg.beginPath(); mg.arc((s.x - ox) * k, (s.y - oy) * k, 3.2 * cam.dpr, 0, TAU); mg.fill(); }
    const P = E.player;
    mg.fillStyle = '#fff'; mg.strokeStyle = '#000'; mg.lineWidth = 1;
    mg.beginPath(); mg.arc((P.x - ox) * k, (P.y - oy) * k, 3 * cam.dpr, 0, TAU); mg.fill(); mg.stroke();
  }

  A.render = function (time) {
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
      if (!inView(a.x, a.y, 40)) continue;
      const sol = a.kind === 'soldier';
      drawAnt(g, a.x, a.y, a.ang, sol ? 0.95 : 0.85, a.kind, a.anim, { carry: a.carry, flash: a.flash > 0, still: false });
      if (a.hp < a.maxhp) hpBar(a.x, a.y - (sol ? 17 : 13), sol ? 20 : 15, a.hp / a.maxhp, '#ff8a5c');
    }

    for (const sp of E.spiders) {
      if (sp.state === 'dead') continue;
      if (!inView(sp.x, sp.y, 50)) continue;
      drawSpider(sp);
      if (sp.hp < sp.maxhp) hpBar(sp.x, sp.y - 34, 30, sp.hp / sp.maxhp, '#ff5a4a');
      if (sp.state === 'chase') {
        g.textAlign = 'center';
        g.font = 'bold 20px system-ui, sans-serif';
        g.lineWidth = 4; g.strokeStyle = '#000'; g.fillStyle = '#ff3b30';
        g.strokeText('!', sp.x, sp.y - 42); g.fillText('!', sp.x, sp.y - 42);
      }
    }

    // игрок — та же модель, что у рабочего, только чуть крупнее и с мягким кольцом
    const P = E.player;
    g.fillStyle = 'rgba(255,240,170,.2)';
    g.beginPath(); g.arc(P.x, P.y, 19, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,240,170,.65)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(P.x, P.y, 19, 0, TAU); g.stroke();
    drawAnt(g, P.x, P.y, P.ang, 1.0, 'worker', P.anim, { carry: P.carry, flash: P.flash > 0, still: !P.moving });
    if (P.hp < P.maxhp) hpBar(P.x, P.y - 22, 26, P.hp / P.maxhp, '#6fe36a');
    if (P.gnode && P.gather > 0) {
      const n = P.gnode;
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 6;
      g.beginPath(); g.arc(n.x, n.y, 26, 0, TAU); g.stroke();
      g.strokeStyle = '#ffd56b'; g.lineWidth = 4;
      g.beginPath(); g.arc(n.x, n.y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, P.gather)); g.stroke();
    }

    drawFx();
    drawNight();

    miniFrame++;
    if (miniFrame % 4 === 0) drawMini();
  };
})(window.AWE);
