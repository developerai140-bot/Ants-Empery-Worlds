(function (A) {
  'use strict';

  const C = A.C, W = A.World, E = A.Ent, N = C.NEST, D = A.Display;
  const TAU = Math.PI * 2;

  const canvas = document.getElementById('game');
  const g = canvas.getContext('2d', { alpha: false, desynchronized: true });
  const mini = document.getElementById('mini');
  const mg = mini.getContext('2d');

  const cam = A.cam = { x: N.x, y: N.y, z: 1, w: 800, h: 360, dpr: 1, vw: 800, vh: 360 };
  let groundPat = null, shapePath = null, sandPat = null, waterPat = null;
  let miniFrame = 0, T = 0;                     // T — время для анимаций

  // Трава: низкочастотные пятна, почва, мелкая крапинка, тысячи стебельков, клевер и сухая трава. Плитка бесшовная
  function makeGround() {
    const S = 384, c = document.createElement('canvas');
    c.width = c.height = S;
    const t = c.getContext('2d'), R = A.mulberry(7);
    const rep = function (x, y, r, fn) {                      // рисуем и копии у краёв, чтобы плитка стыковалась
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const X = x + ox * S, Y = y + oy * S;
        if (X < -r || X > S + r || Y < -r || Y > S + r) continue;
        fn(X, Y);
      }
    };
    t.fillStyle = '#4c7a30'; t.fillRect(0, 0, S, S);
    const tones = ['#6a9a3c', '#3d6a26', '#5b8a35', '#7aa043', '#456f2a'];
    for (let i = 0; i < 70; i++) {                              // мягкие пятна разных зелёных
      const x = R() * S, y = R() * S, r = 30 + R() * 80, col = tones[Math.floor(R() * tones.length)];
      rep(x, y, r, function (X, Y) {
        const g2 = t.createRadialGradient(X, Y, 0, X, Y, r); g2.addColorStop(0, col + '30'); g2.addColorStop(1, col + '00');
        t.fillStyle = g2; t.fillRect(X - r, Y - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 16; i++) {                              // проплешины голой земли
      const x = R() * S, y = R() * S, rx = 8 + R() * 18, ry = 5 + R() * 10, a = R() * 3;
      rep(x, y, rx, function (X, Y) { t.fillStyle = 'rgba(108,82,48,.16)'; t.beginPath(); t.ellipse(X, Y, rx, ry, a, 0, 6.3); t.fill(); });
    }
    for (let i = 0; i < 2600; i++) {                            // крапинка
      t.fillStyle = R() < 0.5 ? 'rgba(25,60,20,.20)' : 'rgba(170,205,100,.14)';
      t.fillRect(R() * S, R() * S, 1 + R() * 2, 1 + R() * 2);
    }
    const greens = ['#2f5f22', '#3d7a2a', '#4f8f33', '#68a43d', '#86b84a', '#9ec45a'];
    t.lineCap = 'round';
    for (let i = 0; i < 1700; i++) {                            // стебельки травы
      const x = R() * S, y = R() * S, h = 4 + R() * 9, bend = (R() - 0.5) * 5, col = greens[Math.floor(R() * greens.length)];
      rep(x, y, 14, function (X, Y) {
        t.strokeStyle = col; t.lineWidth = 0.7 + R() * 0.6;
        t.beginPath(); t.moveTo(X, Y); t.quadraticCurveTo(X + bend * 0.4, Y - h * 0.6, X + bend, Y - h); t.stroke();
      });
    }
    for (let i = 0; i < 160; i++) {                             // сухие жёлтые травинки
      const x = R() * S, y = R() * S, h = 4 + R() * 7, bend = (R() - 0.5) * 6;
      rep(x, y, 12, function (X, Y) {
        t.strokeStyle = 'rgba(190,180,100,.55)'; t.lineWidth = 0.7;
        t.beginPath(); t.moveTo(X, Y); t.quadraticCurveTo(X + bend * 0.4, Y - h * 0.6, X + bend, Y - h); t.stroke();
      });
    }
    for (let i = 0; i < 46; i++) {                              // кустики клевера
      const x = R() * S, y = R() * S;
      rep(x, y, 8, function (X, Y) {
        t.fillStyle = 'rgba(40,95,40,.7)';
        for (let k = 0; k < 3; k++) { t.beginPath(); t.arc(X + Math.cos(k * 2.1) * 2.1, Y + Math.sin(k * 2.1) * 2.1, 1.9, 0, 6.3); t.fill(); }
        t.fillStyle = 'rgba(150,210,110,.5)'; t.beginPath(); t.arc(X, Y, 1, 0, 6.3); t.fill();
      });
    }
    return g.createPattern(c, 'repeat');
  }

  function tilePat(S, draw) {
    const c = document.createElement('canvas'); c.width = c.height = S;
    draw(c.getContext('2d'), S, A.mulberry(S * 7 + 1));
    return g.createPattern(c, 'repeat');
  }
  // Песок берега: зёрна разных оттенков и галька
  function makeSand() {
    return tilePat(192, function (t, S, R) {
      t.fillStyle = '#cdbb86'; t.fillRect(0, 0, S, S);
      for (let i = 0; i < 2600; i++) { t.fillStyle = ['rgba(150,125,70,.35)', 'rgba(240,225,170,.4)', 'rgba(110,90,50,.3)', 'rgba(255,245,210,.35)'][Math.floor(R() * 4)]; t.fillRect(R() * S, R() * S, 1 + R() * 1.6, 1 + R() * 1.6); }
      for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 1.5 + R() * 2.5; t.fillStyle = 'rgba(120,105,80,.45)'; t.beginPath(); t.ellipse(x, y, r, r * 0.7, R() * 3, 0, 6.3); t.fill(); t.fillStyle = 'rgba(255,255,240,.3)'; t.beginPath(); t.ellipse(x - 0.5, y - 0.5, r * 0.5, r * 0.3, 0, 0, 6.3); t.fill(); }
      for (let i = 0; i < 6; i++) { const y = R() * S; t.strokeStyle = 'rgba(120,100,60,.18)'; t.lineWidth = 1; t.beginPath(); t.moveTo(0, y); t.bezierCurveTo(S * 0.3, y - 6, S * 0.6, y + 6, S, y); t.stroke(); }   // следы волн
    });
  }
  // Вода: светлые изгибающиеся линии бликов, которые медленно плывут
  function makeWater() {
    return tilePat(160, function (t, S, R) {
      for (let i = 0; i < 26; i++) {
        const x = R() * S, y = R() * S, w = 18 + R() * 40;
        t.strokeStyle = 'rgba(210,240,250,' + (0.1 + R() * 0.14) + ')'; t.lineWidth = 0.8 + R() * 1.2; t.lineCap = 'round';
        for (let ox = -1; ox <= 1; ox++) { t.beginPath(); t.moveTo(x + ox * S, y); t.quadraticCurveTo(x + ox * S + w / 2, y - 4 - R() * 3, x + ox * S + w, y); t.stroke(); }
      }
      for (let i = 0; i < 60; i++) { t.fillStyle = 'rgba(20,70,90,.07)'; t.fillRect(R() * S, R() * S, 2 + R() * 4, 1); }
    });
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
    cam.base = Math.max(0.9, Math.min(2.6, Math.min(w, h) / 340));
    A.applyZoom();
    const mw = w < 560 ? 104 : 124, mh = Math.round(mw * 0.75);
    mini.width = Math.round(mw * dpr); mini.height = Math.round(mh * dpr);
    mini.style.width = mw + 'px'; mini.style.height = mh + 'px';
    document.documentElement.style.setProperty('--mw', mw + 'px'); document.documentElement.style.setProperty('--mh', mh + 'px');
  };

  // Камера жёстко следует за игроком: никакого сглаживания — значит, нет и «подёргиваний»
  // Масштаб: база по размеру экрана × множитель игрока (кнопки +/−, щипок, колесо мыши)
  A.applyZoom = function () {
    const z = (A.state && A.state.settings.zoom) || 1;
    cam.z = (cam.base || 1) * z;
    cam.vw = cam.w / cam.z; cam.vh = cam.h / cam.z;
  };
  A.setZoom = function (z) {
    z = Math.max(C.ZOOM.min, Math.min(C.ZOOM.max, z));
    A.state.settings.zoom = Math.round(z * 100) / 100;
    A.applyZoom();
  };

  A.updateCamera = function () {
    if (!A.started) {                                   // заставка: камера плавно облетает гнездо
      cam.x = N.x + Math.cos(T * 0.07) * 330; cam.y = N.y + Math.sin(T * 0.07) * 220;
      return;
    }
    const P = A.inside ? E.inner : E.player;
    cam.x = P.x; cam.y = P.y;
  };

  // ---------- предметы ----------
  function lg(c, x0, y0, x1, y1, stops) {
    const g2 = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (q) { g2.addColorStop(q[0], q[1]); });
    return g2;
  }

  function leafPine(c) {                 // хвоя сосны: пара игл, слегка изогнутых, с мелкозубчатым краем и жёлобком
    for (let d = -1; d <= 1; d += 2) {
      c.save(); c.rotate(d * 0.04);
      const tip = [10.8, d * 3.1], mid = [0.5, d * 2.0 + d * 0.3];
      c.fillStyle = lg(c, 0, d * -1, 0, d * 3, [[0, d < 0 ? '#2a6a34' : '#3d8c46'], [0.5, d < 0 ? '#3b8444' : '#59a45a'], [1, '#1f5a2c']]);
      c.beginPath(); c.moveTo(-9, -1.15);
      c.quadraticCurveTo(mid[0], mid[1] - 1.2, tip[0], tip[1]);
      c.quadraticCurveTo(mid[0], mid[1] + 1.3, -9, 1.15);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(20,60,30,.55)'; c.lineWidth = 0.35; c.stroke();
      c.strokeStyle = 'rgba(220,255,210,.4)'; c.lineWidth = 0.35;                                 // светлый блик и жёлобок по длине
      c.beginPath(); c.moveTo(-8.5, d * 0.1); c.quadraticCurveTo(mid[0], mid[1] - 0.3, tip[0] - 0.8, tip[1] - d * 0.2); c.stroke();
      c.strokeStyle = 'rgba(10,45,20,.55)'; c.lineWidth = 0.28;                                   // мелкие зубчики по краю
      for (let k = 0; k < 14; k++) {
        const u = k / 14, x = -8 + u * 18.4, y = d * (1.1 + u * u * 1.9);
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.5, y + d * 0.45); c.stroke();
      }
      c.restore();
    }
    c.fillStyle = lg(c, -12, -2, -8, 2, [[0, '#c08a4a'], [0.5, '#8a5a2c'], [1, '#4e2f14']]);         // чешуйчатое влагалище у основания
    c.beginPath(); c.ellipse(-9.5, 0, 1.9, 2.3, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(30,15,4,.7)'; c.lineWidth = 0.35;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(-9.5, 0, 0.8 + k * 0.5, 0.5, 5.8); c.stroke(); }
  }

  function leafBirch(c) {                // берёза: яйцевидно-ромбический лист, двоякозубчатый край, вытянутая верхушка, жилки входят в зубцы
    c.strokeStyle = '#6a7a34'; c.lineWidth = 1; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-12.5, 0.4); c.quadraticCurveTo(-9.5, 0.6, -7, 0); c.stroke();           // черешок
    const N = 22, up = [], dn = [];
    for (let i = 0; i <= N; i++) {
      const x = i / N;
      let w = 6.3 * Math.pow(Math.sin(Math.PI * Math.pow(x, 0.58)), 0.9);
      if (x > 0.76) w *= 1 - (x - 0.76) * 0.96;
      const big = (i % 3 === 0) ? 1.2 : ((i & 1) ? 0.98 : 0.86);                                        // крупные и мелкие зубцы
      const asym = 1 + 0.06 * Math.sin(i * 1.7);
      up.push([-7 + x * 17.5, -w * big * asym]); dn.push([-7 + x * 17.5, w * big]);
    }
    c.beginPath(); c.moveTo(up[0][0], 0);
    up.forEach(function (q) { c.lineTo(q[0], q[1]); });
    for (let i = N; i >= 0; i--) c.lineTo(dn[i][0], dn[i][1]);
    c.closePath();
    c.fillStyle = lg(c, 0, -6.5, 0, 6.5, [[0, '#b5dc6a'], [0.45, '#86c64e'], [1, '#4f9a34']]); c.fill();
    c.strokeStyle = 'rgba(35,75,20,.7)'; c.lineWidth = 0.45; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = '#5b9a36'; c.lineWidth = 0.9;                                                      // главная жилка
    c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(0, 0.4, 10, 0); c.stroke();
    c.strokeStyle = 'rgba(70,125,40,.85)'; c.lineWidth = 0.45;                                        // боковые жилки идут в зубцы
    c.beginPath();
    for (let k = 0; k < 7; k++) { const x = -5 + k * 2.4, h = 5.2 - Math.abs(k - 2.5) * 0.45; c.moveTo(x, 0); c.quadraticCurveTo(x + 1.2, -h * 0.5, x + 3, -h); c.moveTo(x, 0); c.quadraticCurveTo(x + 1.2, h * 0.5, x + 3, h * 0.95); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(0.5, -2.6, 5.5, 1.1, 0.05, 0, TAU); c.fill();
    c.fillStyle = 'rgba(30,70,15,.14)'; c.beginPath(); c.ellipse(1, 3, 6, 1.6, 0, 0, TAU); c.fill();
  }

  function leafMaple(c) {                // клён: пальчато-лопастной лист, 5 острых лопастей, сердцевидное основание, жилки веером
    const tips = [[-78, 7.4], [-39, 10.2], [0, 11.6], [39, 10.2], [78, 7.4]];
    const P = function (deg, r) { const a = deg * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
    c.strokeStyle = '#7a4a22'; c.lineWidth = 1; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-2, 0); c.quadraticCurveTo(-7, -0.8, -12, 0.2); c.stroke();
    const pts = [P(-142, 2.2), P(-118, 3.8), P(-98, 4.8)];                                            // сердцевидное основание
    tips.forEach(function (t, i) {                                   // каждая лопасть: широкое основание, острый кончик и пара зубчиков
      pts.push(P(t[0] - 15, t[1] * 0.56), P(t[0] - 9, t[1] * 0.78), P(t[0] - 7, t[1] * 0.7), P(t[0] - 3, t[1] * 0.95), P(t[0], t[1]),
               P(t[0] + 3, t[1] * 0.95), P(t[0] + 7, t[1] * 0.7), P(t[0] + 9, t[1] * 0.78), P(t[0] + 15, t[1] * 0.56));
      if (i < tips.length - 1) pts.push(P((t[0] + tips[i + 1][0]) / 2, 5.2));
    });
    pts.push(P(98, 4.8), P(118, 3.8), P(142, 2.2));
    const rg = c.createRadialGradient(-1, 0, 1, 3, 0, 13);
    rg.addColorStop(0, '#9fc23a'); rg.addColorStop(0.45, '#e2a23a'); rg.addColorStop(0.8, '#d4632b'); rg.addColorStop(1, '#a93a1e');
    c.fillStyle = rg;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    pts.forEach(function (q) { c.lineTo(q[0], q[1]); });
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(100,35,12,.7)'; c.lineWidth = 0.4; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = 'rgba(110,50,14,.7)'; c.lineWidth = 0.45;                                         // жилки расходятся веером от черешка
    c.beginPath();
    tips.forEach(function (t) {
      const q = P(t[0], t[1] * 0.93); c.moveTo(-1.5, 0); c.lineTo(q[0], q[1]);
      for (let k = 1; k <= 2; k++) { const m = P(t[0], t[1] * (0.2 + k * 0.26)), s1 = P(t[0] - 16, t[1] * (0.3 + k * 0.26)), s2 = P(t[0] + 16, t[1] * (0.3 + k * 0.26)); c.moveTo(m[0], m[1]); c.lineTo(s1[0], s1[1]); c.moveTo(m[0], m[1]); c.lineTo(s2[0], s2[1]); }
    });
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(3, -2.4, 4.4, 1.1, -0.3, 0, TAU); c.fill();
  }

  // Шляпка-купол с градиентом и бликом (у грибов теперь только шляпка и ножка)
  function mushCap(c, rx, ry, top, mid, base, edge) {
    c.fillStyle = lg(c, 0, -1 - ry, 0, -1, [[0, top], [0.5, mid], [1, base]]);
    c.beginPath(); c.ellipse(0, -1, rx, ry, 0, Math.PI, TAU); c.closePath(); c.fill();
    const rg = c.createRadialGradient(-rx * 0.35, -1 - ry * 0.55, 1, -rx * 0.1, -1 - ry * 0.3, rx * 1.1);   // мягкий объём
    rg.addColorStop(0, 'rgba(255,255,255,.34)'); rg.addColorStop(0.5, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(0,0,0,.28)');
    c.fillStyle = rg; c.fill();
    c.strokeStyle = edge; c.lineWidth = 0.7; c.stroke();
    c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(rx * 0.35, -1 - ry * 0.18, rx * 0.55, ry * 0.12, 0.2, 0, TAU); c.fill();
  }

  function mushStem(c, w0, w1, y1, c0, c1, edge) {
    c.fillStyle = lg(c, -w1, 0, w1, 0, [[0, c0], [0.45, c1], [1, c0]]);
    c.beginPath(); c.moveTo(-w0, -1); c.quadraticCurveTo(-w1 * 1.1, (y1 - 1) * 0.55, -w1, y1); c.lineTo(w1, y1); c.quadraticCurveTo(w1 * 1.1, (y1 - 1) * 0.55, w0, -1); c.closePath(); c.fill();
    c.strokeStyle = edge; c.lineWidth = 0.5; c.stroke();
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(w1 * 0.3, 0, w1 * 0.6, y1 - 1);
  }

  // Мухомор: красная шляпка с белыми пятнами и белая ножка
  function mushAmanita(c) {              // мухомор: красная шляпка с белыми хлопьями, юбочное кольцо, клубневидное основание с остатками покрывала
    c.fillStyle = lg(c, -3, 0, 3, 0, [[0, '#d9cfb4'], [0.5, '#f3ecd6'], [1, '#cfc4a6']]);
    c.beginPath(); c.ellipse(0, 7.6, 3.9, 2.4, 0, 0, TAU); c.fill();                                   // клубень
    c.strokeStyle = 'rgba(120,100,60,.5)'; c.lineWidth = 0.4; c.stroke();
    c.fillStyle = 'rgba(255,255,245,.95)';
    [[-2.4, 7.4], [-0.8, 8.5], [1.4, 8.2], [2.8, 7.2]].forEach(function (q) { c.beginPath(); c.ellipse(q[0], q[1], 0.7, 0.5, 0, 0, TAU); c.fill(); });   // остатки покрывала
    mushStem(c, 2.2, 2.8, 7.4, '#e4dbc0', '#fbf6e6', 'rgba(120,100,60,.5)');
    c.fillStyle = lg(c, 0, 1.4, 0, 3.8, [[0, '#fffdf2'], [1, '#d8cfb4']]);                             // плёнчатое кольцо-«юбочка»
    c.beginPath(); c.moveTo(-2.4, 2); c.quadraticCurveTo(-5.2, 3.6, -4.4, 5); c.quadraticCurveTo(0, 4.2, 4.4, 5); c.quadraticCurveTo(5.2, 3.6, 2.4, 2); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(110,90,50,.5)'; c.lineWidth = 0.35; c.stroke();
    mushCap(c, 10, 8, '#ee5a40', '#d2402c', '#a62616', 'rgba(90,15,8,.75)');
    c.fillStyle = '#fffaf0';
    [[-5.2, -3.4, 1.4, 1.0], [-1.2, -6.4, 1.6, 1.1], [3.2, -5, 1.3, 0.9], [5.8, -2.4, 1.1, 0.8], [0.8, -2.4, 1.2, 0.9], [-7, -1.6, 0.9, 0.6], [2, -7.2, 0.9, 0.6], [-3.4, -6.6, 0.8, 0.6], [-4.4, -1.4, 0.8, 0.5], [7.2, -1.2, 0.7, 0.45]].forEach(function (q) {
      c.beginPath(); c.ellipse(q[0], q[1], q[2], q[3], 0.3, 0, TAU); c.fill();
    });
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(0, -0.8, 9.8, 1.2, 0, 0, Math.PI); c.fill();   // тень под шляпкой
  }

  // Белый гриб: толстая бочонковидная ножка и бурая подушковидная шляпка
  function mushBoletus(c) {              // белый гриб: толстая бочонковидная ножка с сеточкой, бурая подушковидная шляпка со светлой кромкой
    mushStem(c, 3.6, 5.4, 8.6, '#d6c49a', '#f0e3c2', 'rgba(110,90,50,.5)');
    c.strokeStyle = 'rgba(255,250,235,.7)'; c.lineWidth = 0.4;                                          // тонкая светлая сеточка в верхней части
    c.beginPath();
    for (let r = 0; r < 4; r++) for (let k = -3; k <= 3; k++) { const x = k * 1.35 + (r % 2) * 0.67, y = -0.4 + r * 1.3; c.moveTo(x, y); c.lineTo(x + 0.67, y + 1.3); c.moveTo(x + 0.67, y); c.lineTo(x, y + 1.3); }
    c.stroke();
    mushCap(c, 10.8, 8.2, '#dcb87f', '#b9854a', '#8a5426', 'rgba(70,40,15,.75)');
    c.fillStyle = 'rgba(255,245,215,.34)'; c.beginPath(); c.ellipse(0, -1.5, 10.3, 1.2, 0, 0, Math.PI); c.fill();   // светлый трубчатый слой у края
    c.strokeStyle = 'rgba(90,55,20,.25)'; c.lineWidth = 0.4;                                            // лёгкие трещинки кожицы
    c.beginPath(); c.moveTo(-3, -6); c.lineTo(-1.6, -4.6); c.moveTo(3.4, -5.4); c.lineTo(2.2, -3.6); c.stroke();
  }

  // Подосиновик: оранжево-красная шляпка и высокая ножка
  function mushLeccinum(c) {             // подосиновик: оранжево-красная бархатистая шляпка, высокая ножка с тёмными чешуйками
    c.save(); c.translate(0, -1);
    mushStem(c, 2.0, 2.8, 10.6, '#d6d0be', '#f2eee0', 'rgba(100,95,80,.5)');
    c.fillStyle = '#3e3834';                                                                           // продольные чешуйки
    for (let i = 0; i < 12; i++) {
      const y = i * 0.86 - 0.1, o = (i % 2) ? -1.1 : 0.9;
      c.fillRect(-1.8 + o, y, 0.5, 0.9); c.fillRect(-0.2 + o * 0.4, y + 0.4, 0.5, 0.9); c.fillRect(1.2 + o * 0.3, y, 0.5, 0.9);
    }
    mushCap(c, 9.6, 7.2, '#ee9552', '#d2622d', '#a43c18', 'rgba(80,25,8,.75)');
    c.fillStyle = 'rgba(255,255,255,.07)';                                                              // бархатистая кожица
    for (let i = 0; i < 24; i++) { c.beginPath(); c.arc(-7 + (i * 5.7) % 14, -2 - ((i * 3.3) % 6), 0.5, 0, TAU); c.fill(); }
    c.restore();
  }

  // Жёлудь: плотный орех в чешуйчатой шапочке
  function nutShape(c) {                 // жёлудь: гладкий блестящий плод в чешуйчатой шапочке (плюске) с плодоножкой
    const rg = c.createRadialGradient(-2.8, 0, 0.8, 0, 2, 10.5);
    rg.addColorStop(0, '#e2b06a'); rg.addColorStop(0.45, '#b47b3a'); rg.addColorStop(1, '#6a4120');
    c.fillStyle = rg;
    c.beginPath(); c.moveTo(0, 10.8); c.bezierCurveTo(-8.8, 7.5, -8.2, -1, -7.6, -3); c.lineTo(7.6, -3); c.bezierCurveTo(8.2, -1, 8.8, 7.5, 0, 10.8); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(55,28,8,.6)'; c.lineWidth = 0.5; c.stroke();
    c.strokeStyle = 'rgba(80,45,15,.3)'; c.lineWidth = 0.4;                                              // тонкие продольные полоски
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 2.4, -2); c.quadraticCurveTo(k * 3.2, 4, k * 0.6, 10); c.stroke(); }
    c.fillStyle = 'rgba(255,245,215,.45)'; c.beginPath(); c.ellipse(-3.2, 2.6, 1.3, 4, 0.12, 0, TAU); c.fill();   // блик
    c.fillStyle = '#5a3a1a'; c.beginPath(); c.ellipse(0, 10.4, 0.9, 0.7, 0, 0, TAU); c.fill();           // носик
    c.fillStyle = lg(c, 0, -9.5, 0, -2, [[0, '#9a6a36'], [0.6, '#74481f'], [1, '#4e2e12']]);              // шапочка
    c.beginPath(); c.ellipse(0, -3.4, 8.6, 5.6, 0, Math.PI, TAU); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(25,12,3,.65)'; c.lineWidth = 0.45;
    for (let r = 0; r < 4; r++) for (let k = -4; k <= 4; k++) {                                          // чешуйки плюски рядами
      const x = k * 2 + (r % 2), y = -3.8 - r * 1.5, w = 7.6 - r * 1.3;
      if (Math.abs(x) > w) continue;
      c.beginPath(); c.arc(x, y, 1.15, 0.1, Math.PI - 0.1); c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-3, -7, 2.6, 0.9, -0.3, 0, TAU); c.fill();
    c.strokeStyle = '#4b2e14'; c.lineWidth = 1.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -8.8); c.quadraticCurveTo(0.2, -10.4, 1, -11.4); c.stroke();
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

  function drawLarva(c, x, y, pr, soldier, t) {
    const sz = (soldier ? 11 : 8) + (soldier ? 8 : 6) * Math.max(0.15, Math.min(1, pr));
    c.save(); c.translate(x, y);
    if (t !== undefined) { c.rotate(Math.sin(t * 2.4 + x * 0.07) * 0.14); c.scale(1 + Math.sin(t * 3.2 + y * 0.05) * 0.04, 1 - Math.sin(t * 3.2 + y * 0.05) * 0.04); }   // личинка шевелится
    larvaShape(c, sz, soldier);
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
      nutShape(c);
    } else if (t === 'oldnut') {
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
    queen:   { body: '#2a1e17', head: '#2f221b', leg: '#6a4630', mand: '#150e0a', gloss: 'rgba(255,255,255,.09)' },
    rworker:  { body: '#8c2d1c', head: '#8c2d1c', leg: '#5a1c12', mand: '#2a0d08', gloss: 'rgba(255,230,210,.2)' },
    rsoldier: { body: '#7c2417', head: '#862a1a', leg: '#4e170f', mand: '#220a06', gloss: 'rgba(255,230,210,.2)' },
    rqueen:   { body: '#8a2e1d', head: '#932f1e', leg: '#5a1c12', mand: '#2a0d08', gloss: 'rgba(255,230,210,.14)' }
  };
  const BASE = { rworker: 'worker', rsoldier: 'soldier', rqueen: 'queen' };

  function ell(c, x, y, rx, ry, col) {
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  }

  // Три пары ног: тазик → бедро → голень → лапка. Ходьба «треногой», лапа плавно поднимается в фазе переноса
  function legs(c, col, lw, hipX, hw, L, anim, still) {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < 3; i++) {
        const ph = anim * 1.15 + (((i + (s > 0 ? 1 : 0)) & 1) ? Math.PI : 0);
        const sw = still ? 0 : Math.sin(ph), lift = still ? 0 : Math.max(0, Math.cos(ph));
        const dir = i === 0 ? 1 : (i === 1 ? 0.15 : -1), hx = hipX[i];
        const kx = hx + dir * 2.4 * L + sw * 1.0 * L, ky = s * (hw + 4.8 * L + lift * 0.5 * L);
        const fx = hx + dir * 5.2 * L + sw * 3.0 * L, fy = s * (hw + 8.4 * L - lift * 1.6 * L);
        c.lineWidth = lw;
        c.beginPath(); c.moveTo(hx, s * hw); c.lineTo(kx, ky); c.stroke();
        c.lineWidth = lw * 0.78;
        c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, fy); c.lineTo(fx + dir * 1.1 * L, fy + s * 0.9 * L); c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(kx, ky, lw * 0.5, 0, TAU); c.fill();                       // сустав
      }
    }
  }

  // Усики: короткий скапус и жгутик из члеников, который плавно покачивается и сужается к концу
  function antennae(c, col, ax, ay, scape, spread, wig, fl) {
    c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let s = -1; s <= 1; s += 2) {
      const sway = wig * (s > 0 ? 1 : 0.8);
      let x = ax, y = s * ay;
      // скапус: вперёд и наружу
      const a0 = 0.95 + sway * 0.18;
      const ex = x + Math.cos(a0) * scape * 0.55 + scape * 0.25, ey = y + s * Math.sin(a0) * scape;
      c.lineWidth = 1.15;
      c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
      // жгутик: пять члеников, изгиб к концу
      x = ex; y = ey;
      const seg = fl / 5;
      let ang = 0.55 - sway * 0.25;
      for (let i = 0; i < 5; i++) {
        ang -= 0.2 + sway * 0.07 * (i + 1) * 0.5;
        const nx = x + Math.cos(ang) * seg, ny = y + s * Math.sin(-ang) * seg * 0.9 - s * 0.0;
        c.lineWidth = 1.0 - i * 0.12;
        c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
        x = nx; y = ny;
      }
      c.beginPath(); c.arc(x, y, 0.75, 0, TAU); c.fill();                  // кончик
      c.beginPath(); c.arc(ex, ey, 0.7, 0, TAU); c.fill();                  // «локоть»
    }
  }

  function wigOf(anim, o) { return o.still ? Math.sin((o.t || 0) * 2.3) * 0.3 : Math.sin(anim * 0.9) * 0.55; }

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
    legs(c, p.leg, 1.3, [3.8, 0.8, -2.2], 1.7, o.dead ? 0.5 : 1.0, anim, o.still);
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
    antennae(c, p.leg, 12.4, 1.5, 3.0, 0.75, wigOf(anim, o), 3.8);
    if (o.carry) drawItem(c, o.carry, 16.5, 0, 0.9, o.sub);
  }

  function modelSoldier(c, p, anim, o) {
    const body = o.flash ? '#ffdcd5' : p.body, head = o.flash ? '#ffdcd5' : p.head;
    ell(c, 0.5, 2.6, 24, 9.5, 'rgba(0,0,0,.24)');
    legs(c, p.leg, 1.8, [4.8, 0.8, -3.0], 2.8, o.dead ? 0.6 : 1.2, anim, o.still);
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
    antennae(c, p.leg, 14.6, 3.3, 3.4, 0.9, wigOf(anim, o), 4.2);
    if (o.carry) drawItem(c, o.carry, 25.5, 0, 0.9, o.sub);
  }

  function modelQueen(c, p, anim, o) {
    const body = p.body, head = p.head;
    ell(c, -9, 4, 44, 16, 'rgba(0,0,0,.24)');
    legs(c, p.leg, 2.3, [8.5, 2.5, -4.2], 6.0, o.dead ? 0.9 : 1.75, anim, o.still);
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
    antennae(c, p.leg, 21.4, 2.0, 4.2, 0.8, wigOf(anim, o), 5.0);
  }

  function drawAnt(c, x, y, ang, sc, kind, anim, o) {
    o = o || {};
    if (o.t === undefined) o.t = T;
    c.save(); c.translate(x, y); c.rotate(ang);
    if (!o.still) {                                   // при ходьбе корпус слегка раскачивается из стороны в сторону и подпрыгивает
      c.rotate(Math.sin(anim * 1.15) * 0.05);
      c.translate(0, Math.sin(anim * 1.15 + 1.2) * 0.45 * sc);
    }
    const br = Math.sin(o.t * 2.0 + x * 0.05) * 0.012;  // дыхание
    c.scale(sc * (1 + br), sc * (1 - br));
    const p = PAL[kind], base = BASE[kind] || kind;
    if (base === 'soldier') modelSoldier(c, p, anim, o);
    else if (base === 'queen') modelQueen(c, p, anim, o);
    else modelWorker(c, p, anim, o);
    c.restore();
  }

  // Картинки для меню «Армия» и бестиария
  const PREV = {
    worker: { sc: 5.0, cx: 2.9 }, soldier: { sc: 4.1, cx: 2.7 }, queen: { sc: 2.7, cx: -6 },
    dwarf: { sc: 5.2, cx: -0.5 }, centipede: { sc: 1.75, cx: -46 }, worm: { sc: 3.2, cx: -29 },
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
    if (kind === 'worker' || kind === 'soldier' || kind === 'queen' || kind === 'rworker' || kind === 'rsoldier' || kind === 'rqueen') drawAnt(c, 0, 0, 0, sc, kind, 0, { still: true });
    else if (kind === 'dwarf' || kind === 'centipede' || kind === 'worm') drawCreature(c, kind, 0, 0, 0, sc, 1.3, false);
    else if (kind.indexOf('leaf:') === 0) { c.rotate(-0.35); drawItem(c, 'leaf', 0, 0, sc, kind.slice(5)); }
    else if (kind.indexOf('mushroom:') === 0) drawItem(c, 'mushroom', 0, 0, sc, kind.slice(9));
    else drawItem(c, kind, 0, 0, sc);
    c.restore();
  };
  A.drawAntPreview = A.drawPreview;

  // ---------- существа ----------
  // Карликовый паук (самец Erigoninae): блестящая головогрудь с «башенкой» на голове, овальное брюшко, тонкие ноги
  function modelDwarf(c, anim, flash) {  // карликовый паук-самец (Erigoninae): блестящая головогрудь с «башенкой», волоски, ноги с кольцами
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(-1, 2.6, 12, 7, 0, 0, TAU); c.fill();
    const hip = [3.6, 1.6, -0.4, -2.4], kx = [3.5, 1.5, -1.5, -4], ky = [4.5, 5.5, 5.5, 4.5], fx = [7.5, 4.5, -2, -8], fy = [6.5, 10, 10, 7.5];
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 4; i++) {
      const ph = anim * 1.4 + ((i & 1) ? Math.PI : 0) + (s > 0 ? Math.PI * 0.5 : 0);
      const sw = Math.sin(ph), lift = Math.max(0, Math.cos(ph));
      const hx = hip[i], x1 = hx + kx[i] + sw * 0.8, y1 = s * (1.6 + ky[i] + lift * 0.7), x2 = hx + fx[i] + sw * 1.8, y2 = s * (1.6 + fy[i] - lift * 1.2);
      c.strokeStyle = '#5a3f2e'; c.lineWidth = 1.0; c.beginPath(); c.moveTo(hx, s * 1.6); c.lineTo(x1, y1); c.stroke();          // бедро — темнее
      c.strokeStyle = '#8a6a48'; c.lineWidth = 0.75; c.beginPath(); c.moveTo(x1, y1); c.lineTo((x1 + x2) / 2, (y1 + y2) / 2); c.stroke();  // голень — светлее с кольцом
      c.strokeStyle = '#4a3322'; c.beginPath(); c.moveTo((x1 + x2) / 2, (y1 + y2) / 2); c.lineTo(x2, y2); c.stroke();
      c.fillStyle = '#2c2018'; c.beginPath(); c.arc(x1, y1, 0.65, 0, TAU); c.fill();                                              // сустав
      c.strokeStyle = 'rgba(30,20,12,.8)'; c.lineWidth = 0.3;                                                                      // шипики голени
      for (let k = 0; k < 3; k++) { const u = 0.25 + k * 0.25; c.beginPath(); c.moveTo(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u); c.lineTo(x1 + (x2 - x1) * u + 0.7, y1 + (y2 - y1) * u + s * 0.8); c.stroke(); }
    }
    c.fillStyle = lg(c, -12, -5, -1, 5, [[0, '#4a4340'], [0.5, '#2a2422'], [1, '#141010']]);     // брюшко: овальное, тёмное
    c.beginPath(); c.ellipse(-6.4, 0, 6.4, 4.7, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(-7.4, -1.9, 3.8, 1.0, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(160,150,140,.35)'; c.lineWidth = 0.3;                                    // редкие волоски
    for (let k = 0; k < 14; k++) { const a = k * 0.9, x = -6.4 + Math.cos(a) * 5 * (0.4 + (k % 4) * 0.15), y = Math.sin(a) * 3.6 * (0.4 + (k % 3) * 0.2); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 0.9, y + (y > 0 ? 0.5 : -0.5)); c.stroke(); }
    c.fillStyle = '#3a2518'; c.beginPath(); c.ellipse(-1.2, 0, 1.2, 1, 0, 0, TAU); c.fill();       // стебелёк
    c.fillStyle = flash ? '#ffdcd5' : lg(c, 0, -4, 0, 4, [[0, '#9a5a38'], [0.55, '#6a361e'], [1, '#3a1c0e']]);   // карапакс: гладкий, блестящий
    c.beginPath(); c.ellipse(1.6, 0, 4.9, 3.9, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(20,8,2,.55)'; c.lineWidth = 0.4; c.stroke();
    c.strokeStyle = 'rgba(30,10,2,.55)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(0, -2.6); c.lineTo(0.2, 2.6); c.moveTo(1.8, 0); c.lineTo(-2, 0); c.stroke();    // бороздки
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(0.8, -1.7, 2.8, 0.8, 0, 0, TAU); c.fill();
    c.fillStyle = flash ? '#ffdcd5' : lg(c, 3, 0, 8, 0, [[0, '#7a4428'], [1, '#b0703e']]);          // приподнятая «башенка» головы самца
    c.beginPath(); c.ellipse(5.6, 0, 2.8, 2.5, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(6.6, 0, 1.6, 1.6, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(30,10,0,.8)'; c.lineWidth = 0.5;                                          // железистые ямки по бокам
    for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.arc(4.3, s * 1.9, 0.9, s > 0 ? 3.6 : 2.7, s > 0 ? 5.8 : 5.0); c.stroke(); }
    c.fillStyle = '#060303';                                                                        // глаза: две дуги по четыре
    for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(7.1 + k * 0.28, s * (0.55 + k * 0.38), 0.34, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(7.0, -0.7, 0.14, 0, TAU); c.arc(7.0, 0.5, 0.14, 0, TAU); c.fill();
    c.fillStyle = '#3a1c10'; for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.ellipse(8.3, s * 0.7, 0.95, 0.5, 0, 0, TAU); c.fill(); }   // хелицеры
    c.strokeStyle = '#6a3a22'; c.lineWidth = 0.9;                                                   // увеличенные педипальпы
    for (let s = -1; s <= 1; s += 2) {
      c.beginPath(); c.moveTo(6.6, s * 1.7); c.lineTo(9.4, s * 2.1); c.stroke();
      c.fillStyle = lg(c, 8.5, 0, 10.6, 0, [[0, '#7a4428'], [1, '#a36a3e']]); c.beginPath(); c.ellipse(9.8, s * 2.1, 1.3, 1.1, 0, 0, TAU); c.fill();
    }
  }

  // Почвенная сколопендра (Cryptops): плоское тело из 21 сегмента, ногочелюсти, длинные задние ноги
  function modelCentipede(c, anim, flash) {   // почвенная сколопендра (Cryptops): плоское тело из 21 сегмента, ногочелюсти, задние ноги-«усы»
    const N = 21, sp = 4.6, amp = 2.6, pts = [];
    for (let i = 0; i <= N; i++) pts.push([-i * sp, amp * Math.sin(anim * 1.3 - i * 0.5) * (0.35 + 0.65 * i / N)]);
    const dirAt = function (i) { const q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(N, i + 1)]; return Math.atan2(q0[1] - q1[1], q0[0] - q1[0]); };
    c.fillStyle = 'rgba(0,0,0,.2)';
    for (let i = 0; i <= N; i += 2) { c.beginPath(); c.ellipse(pts[i][0] + 1, pts[i][1] + 3, 5, 4.4, 0, 0, TAU); c.fill(); }
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = N; i >= 1; i--) {                                                              // ноги из трёх члеников, к хвосту длиннее
      const ta = dirAt(i), px = pts[i][0], py = pts[i][1];
      const Ll = 5.5 + i * 0.22, swing = Math.sin(anim * 2.4 - i * 0.55) * 0.55;
      for (let s = -1; s <= 1; s += 2) {
        const na = ta + s * Math.PI / 2;
        const bx = px + Math.cos(na) * 2.6, by = py + Math.sin(na) * 2.6;
        const mx = bx + Math.cos(na) * Ll * 0.5 - Math.cos(ta) * 1.2, my = by + Math.sin(na) * Ll * 0.5 - Math.sin(ta) * 1.2;
        const ex = bx + Math.cos(na) * Ll + Math.cos(ta) * swing * 3 - Math.cos(ta) * 2.2, ey = by + Math.sin(na) * Ll + Math.sin(ta) * swing * 3 - Math.sin(ta) * 2.2;
        c.strokeStyle = '#9b6e32'; c.lineWidth = 1.0; c.beginPath(); c.moveTo(bx, by); c.lineTo(mx, my); c.stroke();
        c.strokeStyle = '#c29a52'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(mx, my); c.lineTo(ex, ey); c.stroke();
        c.fillStyle = '#5a3a14'; c.beginPath(); c.arc(mx, my, 0.5, 0, TAU); c.fill();
        c.strokeStyle = '#4a2d0e'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + Math.cos(na) * 0.9 - Math.cos(ta) * 0.6, ey + Math.sin(na) * 0.9 - Math.sin(ta) * 0.6); c.stroke();   // коготок
      }
    }
    c.strokeStyle = '#b98a42'; c.lineWidth = 1.5;                                               // последняя пара: толстая, вытянутая назад
    for (let s = -1; s <= 1; s += 2) {
      c.beginPath(); c.moveTo(pts[N][0] - 2, pts[N][1] + s * 1.5);
      c.quadraticCurveTo(pts[N][0] - 10, pts[N][1] + s * (3 + Math.sin(anim * 2) * 1.2), pts[N][0] - 18, pts[N][1] + s * (2 + Math.sin(anim * 2 + 1) * 2.4)); c.stroke();
    }
    for (let i = N; i >= 1; i--) {                                                              // тергиты от хвоста к голове
      const ta2 = dirAt(i), k = i / N;
      c.save(); c.translate(pts[i][0], pts[i][1]); c.rotate(ta2);
      const ry = 3.9 - k * 0.9;
      c.fillStyle = flash ? '#ffdcd5' : lg(c, 0, -ry, 0, ry, [[0, (i & 1) ? '#e0bd70' : '#d6b068'], [0.5, (i & 1) ? '#c39a50' : '#b98f48'], [1, '#85622a']]);
      c.beginPath(); c.ellipse(0, 0, sp * 0.82, ry, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(80,52,16,.65)'; c.lineWidth = 0.55; c.stroke();
      c.strokeStyle = 'rgba(120,80,25,.5)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-sp * 0.5, -ry * 0.55); c.lineTo(sp * 0.5, -ry * 0.55); c.moveTo(-sp * 0.5, ry * 0.55); c.lineTo(sp * 0.5, ry * 0.55); c.stroke();  // шов тергита
      c.fillStyle = 'rgba(255,255,255,.26)'; c.beginPath(); c.ellipse(-0.2, -ry * 0.4, sp * 0.55, 0.65, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(60,35,10,.7)'; c.beginPath(); c.arc(0, ry * 0.8, 0.45, 0, TAU); c.fill();   // дыхальце
      c.restore();
    }
    const th = dirAt(0);                                                                        // голова
    c.save(); c.translate(0, pts[0][1]); c.rotate(th);
    c.strokeStyle = '#c29a52'; c.lineWidth = 0.9;
    for (let s = -1; s <= 1; s += 2) {                                                          // членистые усики
      const wv = Math.sin(anim * 2 + s) * 1.6, wv2 = Math.sin(anim * 2.4 + s * 2) * 2.2;
      c.beginPath(); c.moveTo(3, s * 1.5); c.quadraticCurveTo(8, s * (4 + wv), 14, s * (3 + wv2)); c.stroke();
      c.strokeStyle = 'rgba(90,60,20,.7)'; c.lineWidth = 0.3;
      for (let k = 1; k < 9; k++) { const u = k / 9, x = 3 + 11 * u, y = s * (1.5 + (3 + wv2 * 0.5) * u * 1.0); c.beginPath(); c.moveTo(x, y - 0.5); c.lineTo(x, y + 0.5); c.stroke(); }
      c.strokeStyle = '#c29a52'; c.lineWidth = 0.9;
    }
    c.strokeStyle = '#3e1708'; c.lineWidth = 1.7;                                               // ногочелюсти: серповидные клешни
    for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.moveTo(3.6, s * 1.7); c.quadraticCurveTo(7.4, s * 2.8, 8.8, s * 0.4); c.stroke(); }
    c.fillStyle = flash ? '#ffdcd5' : lg(c, -4, 0, 5, 0, [[0, '#a8702f'], [1, '#d09a50']]);
    c.beginPath(); c.ellipse(0, 0, 4.5, 3.7, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(80,45,10,.7)'; c.lineWidth = 0.55; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-0.5, -1.4, 2.4, 0.8, 0, 0, TAU); c.fill();
    c.restore();
  }

  // Энхитреида: тонкий белый кольчатый червячок, полупрозрачный, с пояском
  function modelWorm(c, anim, flash) {       // энхитреида: тонкий, полупрозрачный белый червь с кольцами, щетинками и пояском
    const N = 20, sp = 3.0, amp = 2.0, pts = [];
    for (let i = 0; i <= N; i++) pts.push([-i * sp, amp * Math.sin(anim * 1.6 - i * 0.45)]);
    c.fillStyle = 'rgba(0,0,0,.14)';
    for (let i = 0; i <= N; i += 2) { c.beginPath(); c.ellipse(pts[i][0] + 0.8, pts[i][1] + 2.2, 2.6, 1.6, 0, 0, TAU); c.fill(); }
    for (let i = N; i >= 0; i--) {
      const k = i / N, rr = (i < 2 ? 1.5 + i * 0.4 : 2.2) * (1 - 0.3 * k) * (1 + 0.13 * Math.sin(anim * 2.4 - i * 0.9));
      const x = pts[i][0], y = pts[i][1];
      c.globalAlpha = 0.93;
      c.fillStyle = flash ? '#fff' : ((i >= 5 && i <= 7) ? lg(c, x, y - rr, x, y + rr, [[0, '#f0d6c6'], [1, '#d9b4a2']]) : lg(c, x, y - rr, x, y + rr, [[0, '#fffaf2'], [0.5, '#f1e7d8'], [1, '#d8c2b2']]));
      c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = 'rgba(150,115,95,.4)'; c.lineWidth = 0.4; c.stroke();
      if (i > 1 && (i & 1) === 0) {                                                       // пучки щетинок по бокам
        c.strokeStyle = 'rgba(110,85,65,.5)'; c.lineWidth = 0.3;
        for (let s = -1; s <= 1; s += 2) for (let b = 0; b < 2; b++) { c.beginPath(); c.moveTo(x - b * 0.5, y + s * rr); c.lineTo(x - 0.8 - b * 0.5, y + s * (rr + 0.95)); c.stroke(); }
      }
    }
    c.strokeStyle = 'rgba(170,70,60,.45)'; c.lineWidth = 0.5; c.lineJoin = 'round';        // просвечивающий спинной сосуд
    c.beginPath(); for (let i = 2; i <= N - 1; i++) { if (i === 2) c.moveTo(pts[i][0], pts[i][1]); else c.lineTo(pts[i][0], pts[i][1]); } c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-3, pts[2][1] - 1, 3.4, 0.5, 0, 0, TAU); c.fill();
    c.fillStyle = lg(c, 0.5, 0, 3, 0, [[0, '#ecd0c2'], [1, '#f6e4da']]); c.beginPath(); c.ellipse(1.7, pts[0][1], 1.5, 1.05, 0, 0, TAU); c.fill();   // головная лопасть
  }

  function drawCreature(c, type, x, y, ang, sc, anim, flash) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc, sc);
    if (type === 'centipede') modelCentipede(c, anim, flash);
    else if (type === 'worm') modelWorm(c, anim, flash);
    else modelDwarf(c, anim, flash);
    c.restore();
  }

  // Восклицательный знак над существом
  function mark(x, y, col) {
    const k = 1 + Math.sin(T * 12) * 0.08;
    g.save(); g.translate(x, y); g.scale(k, k);
    g.textAlign = 'center'; g.font = 'bold 22px system-ui, sans-serif';
    g.lineWidth = 4; g.strokeStyle = '#000'; g.fillStyle = col;
    g.strokeText('!', 0, 0); g.fillText('!', 0, 0);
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
    if (!sandPat) { sandPat = makeSand(); waterPat = makeWater(); }

    // остров окружён водой со всех сторон: пустоты за краем нет
    g.fillStyle = '#2b7a8e';
    g.fillRect(x0 - 4, y0 - 4, cam.vw + 8, cam.vh + 8);
    g.fillStyle = waterPat;                                                // блики на воде плывут в разные стороны
    waterPat.setTransform({ a: 1, b: 0, c: 0, d: 1, e: time * 7, f: time * 4 }); g.globalAlpha = 0.9; g.fillRect(x0 - 4, y0 - 4, cam.vw + 8, cam.vh + 8);
    waterPat.setTransform({ a: 1.6, b: 0, c: 0, d: 1.6, e: -time * 5, f: time * 3 }); g.globalAlpha = 0.5; g.fillRect(x0 - 4, y0 - 4, cam.vw + 8, cam.vh + 8);
    g.globalAlpha = 1;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(120,205,220,.14)'; g.lineWidth = 320; g.stroke(shapePath);
    g.strokeStyle = 'rgba(120,205,220,.16)'; g.lineWidth = 200; g.stroke(shapePath);
    g.strokeStyle = 'rgba(150,220,230,.2)';  g.lineWidth = 110; g.stroke(shapePath);
    const k = (time * 0.12) % 1;                         // медленная волна от берега
    g.save();
    g.translate(CE.x, CE.y); g.scale(1.02 + k * 0.05, 1.02 + k * 0.05); g.translate(-CE.x, -CE.y);
    g.strokeStyle = 'rgba(255,255,255,' + (0.25 * (1 - k)) + ')'; g.lineWidth = 3; g.stroke(shapePath);
    g.restore();
    g.strokeStyle = sandPat; g.lineWidth = 64; g.stroke(shapePath);   // песчаный берег

    g.save();
    g.clip(shapePath);
    g.fillStyle = groundPat;               // заливаем только видимый кусок, а не всю карту
    g.fillRect(x0 - 2, y0 - 2, cam.vw + 4, cam.vh + 4);
    for (const p of W.patches) {
      if (Math.abs(p.x - cam.x) > cam.vw / 2 + 120 || Math.abs(p.y - cam.y) > cam.vh / 2 + 120) continue;
      g.fillStyle = 'rgba(112,82,46,.2)';
      g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.ry, p.a, 0, TAU); g.fill();
    }
    g.strokeStyle = sandPat; g.globalAlpha = 0.5; g.lineWidth = 80; g.stroke(shapePath);
    g.globalAlpha = 0.95; g.lineWidth = 36; g.stroke(shapePath); g.globalAlpha = 1;
    g.restore();

    // водоёмы неправильной формы
    for (const p of W.ponds) {
      if (Math.abs(p.x - cam.x) > cam.vw / 2 + p.r + 40 || Math.abs(p.y - cam.y) > cam.vh / 2 + p.r + 40) continue;
      const path = pondPath(p);
      g.save(); g.translate(p.x, p.y);
      g.strokeStyle = sandPat; g.lineWidth = 28; g.stroke(path);
      g.fillStyle = '#2b7a8e'; g.fill(path);
      waterPat.setTransform({ a: 1, b: 0, c: 0, d: 1, e: time * 5, f: time * 3 }); g.fillStyle = waterPat; g.globalAlpha = 0.9; g.fill(path); g.globalAlpha = 1;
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
    for (let pass = 0; pass < 2; pass++) {                      // два оттенка стебельков: тёмные сзади, светлые спереди
      g.strokeStyle = pass ? '#5b9a3a' : '#2f6226'; g.lineWidth = pass ? 1.1 : 1.4;
      g.beginPath();
      for (const t of W.tufts) {
        if (!inView(t.x, t.y, 20)) continue;
        const sway = Math.sin(T * 1.5 + t.x * 0.013 + t.y * 0.007) * (1.2 + A.Weather.wind * 2.4) * t.s;
        for (let i = -2; i <= 2; i++) {
          if (((i + 2) & 1) !== pass) continue;
          const bx = t.x + i * 1.7 * t.s, h = (9 - Math.abs(i) * 1.6) * t.s;
          g.moveTo(bx, t.y);
          g.quadraticCurveTo(bx + i * 1.2 * t.s + sway * 0.4, t.y - h * 0.6, bx + i * 2.8 * t.s + Math.cos(t.a) * 1.6 + sway, t.y - h);
        }
      }
      g.stroke();
    }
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
      g.fillStyle = lg(g, -r.r, -r.r, r.r, r.r, [[0, t[1]], [0.5, t[0]], [1, '#4f4d48']]); g.fill(r.path);
      g.save(); g.translate(-r.r * 0.1, -r.r * 0.14); g.scale(0.74, 0.74); g.fillStyle = t[1]; g.fill(r.path); g.restore();
      g.save(); g.translate(-r.r * 0.26, -r.r * 0.3); g.scale(0.34, 0.34); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(r.path); g.restore();
      g.strokeStyle = 'rgba(30,28,24,.38)'; g.lineWidth = 1.3; g.lineCap = 'round';
      g.fillStyle = 'rgba(0,0,0,.1)'; g.beginPath(); g.ellipse(r.r * 0.25, r.r * 0.3, r.r * 0.6, r.r * 0.28, 0.4, 0, TAU); g.fill();      // тень на нижней грани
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

  // Трупы муравьёв остаются на земле около 5 секунд и под конец тают
  function drawCorpses() {
    for (const cp of E.corpses) {
      if (!inView(cp.x, cp.y, 60)) continue;
      const sc = cp.kind.indexOf('soldier') >= 0 ? 0.95 : (cp.kind.indexOf('queen') >= 0 ? 0.85 : 0.85);
      g.save(); g.globalAlpha = Math.min(1, cp.t / 1.5) * 0.92;
      drawAnt(g, cp.x, cp.y, cp.ang + cp.skew, sc, cp.kind, 0, { still: true, dead: true, t: 0 });
      g.fillStyle = 'rgba(40,30,25,.25)'; g.beginPath(); g.ellipse(cp.x, cp.y, 15 * sc, 7 * sc, cp.ang + cp.skew, 0, TAU); g.fill();    // потускневший панцирь
      g.restore();
    }
  }

  // Гнездо красных муравьёв: тёмный красно-бурый холм (после победы над колонией — разорённый)
  function drawRedNest() {
    const R = W.redNest, alive = A.Red.alive();
    if (!inView(R.x, R.y, 140)) return;
    const grad = g.createRadialGradient(R.x - 8, R.y - 10, 6, R.x, R.y, R.r + 30);
    if (alive) { grad.addColorStop(0, '#b85a36'); grad.addColorStop(0.7, '#843a22'); grad.addColorStop(1, '#52200f'); }
    else { grad.addColorStop(0, '#8a7a68'); grad.addColorStop(0.7, '#665849'); grad.addColorStop(1, '#43392f'); }
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(R.x + 4, R.y + 8, R.r + 30, R.r + 22, 0, 0, TAU); g.fill();
    g.fillStyle = grad; g.beginPath(); g.arc(R.x, R.y, R.r + 26, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(40,12,5,.5)'; g.lineWidth = 2;
    for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(R.x, R.y, R.r + 26 - i * 9, 0, TAU); g.stroke(); }
    g.fillStyle = '#1a0a06'; g.beginPath(); g.ellipse(R.x, R.y, 19, 14, 0, 0, TAU); g.fill();
    g.fillStyle = alive ? '#b05a34' : '#6f6254';
    for (let i = 0; i < 11; i++) {                                                             // хвоинки и камешки на куполе
      const a = i * 0.62 + 0.2, r = R.r + 2 + (i % 4) * 6;
      g.beginPath(); g.arc(R.x + Math.cos(a) * r, R.y + Math.sin(a) * r, 2.5 + (i % 3), 0, TAU); g.fill();
    }
  }

  function drawNodes(time) {
    const S = C.ITEM_SCALE, P = E.player;
    for (const n of W.nodes) {
      if (!inView(n.x, n.y, 60)) continue;
      const bob = Math.sin(time * 2 + n.bob) * 0.8;
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.beginPath(); g.ellipse(n.x, n.y + 7 * S * 0.8, 8 * S, 3.2 * S, 0, 0, TAU); g.fill();
      g.save(); g.translate(n.x, n.y + bob); g.rotate(Math.sin(time * 1.2 + n.bob) * 0.05 * (1 + A.Weather.wind)); drawItem(g, n.type, 0, 0, S, n.sub); g.restore();
      if (n.marked) {                                                      // флажок: рабочие ходят только сюда
        const fx = n.x + n.hr * 0.75, fy = n.y - n.hr * 0.15, wv = Math.sin(time * 4 + n.bob) * 2;
        g.strokeStyle = '#efe8d4'; g.lineWidth = 2.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 34); g.stroke();
        g.fillStyle = '#e8402c'; g.beginPath(); g.moveTo(fx, fy - 34); g.quadraticCurveTo(fx + 10, fy - 32 + wv, fx + 20, fy - 27); g.quadraticCurveTo(fx + 10, fy - 24 - wv, fx, fy - 20); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(80,10,5,.7)'; g.lineWidth = 0.8; g.stroke();
      }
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
      if (n.marked) { c.fillStyle = '#e8402c'; c.strokeStyle = '#fff'; c.lineWidth = px(0.6); c.beginPath(); c.arc(n.x + px(5), n.y - px(5), px(2), 0, TAU); c.fill(); c.stroke(); }
    }
    for (const a of E.ants) {                                    // муравьи остаются точками
      if (a.loc === 'in') continue;
      const big = a.kind === 'soldier';                          // солдаты — тоже чёрные точки, но крупнее
      c.fillStyle = '#0d0d0d';
      c.beginPath(); c.arc(a.x, a.y, px(big ? 3.4 : 2), 0, TAU); c.fill();
      if (big) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = px(0.6); c.stroke(); }
    }
    const MAPS = { dwarf: 0.75, centipede: 0.17, worm: 0.26 };
    for (const sp of E.spiders) drawCreature(c, sp.type, sp.x, sp.y, sp.ang, px(MAPS[sp.type]), sp.anim, false);      // существа — модельки
    const rn = W.redNest;                                          // гнездо красных муравьёв
    c.fillStyle = A.Red.alive() ? '#a5482c' : '#6e6256'; c.strokeStyle = '#2a0f08'; c.lineWidth = px(1.1);
    c.beginPath(); c.arc(rn.x, rn.y, px(5.5), 0, TAU); c.fill(); c.stroke();
    for (const u of A.Red.list()) { if (u.queen) continue; c.fillStyle = '#c23a2a'; c.beginPath(); c.arc(u.x, u.y, px(1.9), 0, TAU); c.fill(); }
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
    T = time;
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
    drawRedNest();
    drawNodes(time);

    drawCorpses();
    for (const a of E.ants) {
      if (a.loc === 'in' || !inView(a.x, a.y, 40)) continue;
      const sol = a.kind === 'soldier';
      drawAnt(g, a.x, a.y, a.ang, sol ? 0.95 : 0.85, a.kind, a.anim, { carry: a.carry, sub: a.carrySub, flash: a.flash > 0, still: false });
      if (a.hp < a.maxhp) hpBar(a.x, a.y - (sol ? 17 : 13), sol ? 20 : 15, a.hp / a.maxhp, '#ff8a5c');
    }

    // красные муравьи
    for (const u of A.Red.list()) {
      if (!inView(u.x, u.y, 60)) continue;
      const sol = u.kind === 'rsoldier';
      drawAnt(g, u.x, u.y, u.ang, u.queen ? 0.85 : (sol ? 0.95 : 0.85), u.kind, u.anim, { flash: u.flash > 0, still: !!u.queen || (u.fs === 'gather' && u.state === 'patrol'), carry: u.carry, sub: u.sub });
      if (u.state === 'alert' || u.state === 'chase') mark(u.x, u.y - 24, '#ff3b30');
    }

    // существа
    for (const sp of E.spiders) {
      const d = C.CREATURES[sp.type];
      if (!inView(sp.x, sp.y, 130)) continue;
      drawCreature(g, sp.type, sp.x, sp.y, sp.ang, d.scale, sp.anim, sp.flash > 0);
      if (sp.hp < sp.maxhp) hpBar(sp.x, sp.y - 26, 28, sp.hp / sp.maxhp, '#ff5a4a');
      if (sp.state === 'alert') mark(sp.x, sp.y - 30, '#ffd23a');                // заметил: восклицательный знак
      else if (sp.state === 'chase') mark(sp.x, sp.y - 30, '#ff3b30');
    }

    // игрок — точно такого же размера и вида, как рабочий муравей
    if (!A.started) drawPreviewAnts();
    const P = E.player;
    if (A.started) drawAnt(g, P.x, P.y, P.ang, 0.85, 'worker', P.anim, { carry: P.carry, sub: P.carrySub, flash: P.flash > 0, still: !P.moving });
    if (A.started && P.hp < P.maxhp) hpBar(P.x, P.y - 16, 22, P.hp / P.maxhp, '#6fe36a');
    if (A.started && P.gnode && P.gather > 0) hpBar(P.x, P.y - (P.hp < P.maxhp ? 24 : 16), 22, P.gather, '#ffd56b');   // полоска сбора

    drawFx();
    drawNight();
    A.Weather.draw(g, cam, time);

    miniFrame++;
    if (miniFrame % 4 === 0) drawMini();
    drawFade();
  };

  // Муравьи на заставке: ходят вокруг гнезда, один несёт листок
  function drawPreviewAnts() {
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 ? 1 : -1, a = T * 0.32 * dir + i * 1.05, r = 120 + i * 26;
      const x = N.x + Math.cos(a) * r, y = N.y + Math.sin(a) * r * 0.8;
      const ang = Math.atan2(Math.cos(a) * 0.8 * dir, -Math.sin(a) * dir);
      drawAnt(g, x, y, ang, i === 5 ? 0.95 : 0.85, i === 5 ? 'soldier' : 'worker', T * 6 + i, { carry: i === 2 ? 'leaf' : null, sub: 'maple' });
    }
  }

  function drawFade() {
    if (A.fade <= 0) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = 'rgba(0,0,0,' + Math.min(1, A.fade * 2.5) + ')';
    g.fillRect(0, 0, canvas.width, canvas.height);
  }

  A.gfx = { g: g, cam: cam, canvas: canvas, drawAnt: drawAnt, drawItem: drawItem, drawCreature: drawCreature, drawLarva: drawLarva };
})(window.AWE);
