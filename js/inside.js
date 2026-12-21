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
    barracks: { x: 1300, y: 930,  rx: 190, ry: 120, tun: [800, 930, 1300, 930],  seed: 5 },
    queen:    { x: 800,  y: 1010, rx: 290, ry: 150, tun: null,                  seed: 6 }
  };
  const ORDER = ['leaf', 'mushroom', 'nut', 'nursery', 'barracks', 'queen'];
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
    if (P.carry && !built(P.carry)) A.UI.toast(A.t('toast_nostore', A.t('res_' + P.carry)));
    if (!A.state.flags.h5) { A.state.flags.h5 = true; A.UI.hint(A.t('hint5'), 11000); }
  };

  In.exit = function () {
    const P = E.player;
    A.inside = false;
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

    // добычу нужно донести до камеры своего ресурса
    p.dcd = Math.max(0, p.dcd - dt);
    if (P.carry && built(P.carry) && p.dcd <= 0) {
      const c = CH[P.carry], ex = (p.x - c.x) / (c.rx * 0.8), ey = (p.y - c.y) / (c.ry * 0.8);
      if (ex * ex + ey * ey < 1) {
        if (A.deliver(P.carry, 'player', p.x, p.y, true)) { P.carry = null; P.carrySub = null; }
        else p.dcd = 1.6;
      }
    }

    if (Math.hypot(p.x - EXIT.x, p.y - EXIT.y) < EXIT.r * 0.55) In.exit();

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
      label(g, A.t('lbl_store', A.t('room_' + k), S.rooms[k], res, cap) + (b ? ' ⚒' : ''), c.x, c.y - c.ry - 22);
    });

    // детская: личинки по числу ожидающих
    if (built('nursery')) {
      const c = CH.nursery, R = A.mulberry(404);
      for (let i = 0; i < 14; i++) {
        const a = R() * TAU, r = 0.25 + R() * 0.5, lx = c.x + Math.cos(a) * c.rx * r, ly = c.y + Math.sin(a) * c.ry * r * 0.9;
        g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(lx, ly + 2, 14, 6, 0, 0, TAU); g.fill();   // подстилки
        const q = S.queue[i];
        if (q) {
          const pr = Math.max(0.25, Math.min(1, 1 - q.t / q.total)), sz = 8 + 9 * pr;
          g.fillStyle = '#efe6c8'; g.beginPath(); g.ellipse(lx, ly, sz, sz * 0.55, 0.3, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(120,100,60,.45)'; g.lineWidth = 1;
          for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(lx + j * sz * 0.4, ly - sz * 0.45); g.lineTo(lx + j * sz * 0.4, ly + sz * 0.45); g.stroke(); }
        }
      }
      label(g, A.t('lbl_nursery', S.rooms.nursery, S.queue.length), c.x, c.y - c.ry - 22);
    }

    // казарма: лежанки для солдат
    if (built('barracks')) {
      const c = CH.barracks;
      for (let i = 0; i < 8; i++) {
        const col = i % 4, row = Math.floor(i / 4), mx = c.x - 105 + col * 70, my = c.y - 30 + row * 60;
        g.fillStyle = '#5a3f24'; g.beginPath(); g.ellipse(mx, my, 28, 14, 0, 0, TAU); g.fill();
        g.fillStyle = '#7a5a36'; g.beginPath(); g.ellipse(mx, my - 2, 22, 9, 0, 0, TAU); g.fill();
      }
      label(g, A.t('lbl_barracks', S.rooms.barracks), c.x, c.y - c.ry - 22);
    }

    // королева и яйца
    const qc = CH.queen, R = A.mulberry(909);
    for (let i = 0; i < 9; i++) {
      const a = R() * TAU, r = 0.35 + R() * 0.5, ex = qc.x + Math.cos(a) * qc.rx * r, ey = qc.y + Math.sin(a) * qc.ry * r * 0.9;
      g.fillStyle = '#f2ecd8'; g.beginPath(); g.ellipse(ex, ey, 8, 5.5, a, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(ex - 2, ey - 1.5, 3, 1.6, a, 0, TAU); g.fill();
    }
    if (In.queen) G.drawAnt(g, In.queen.x, In.queen.y, In.queen.ang, 1.0, 'queen', In.queen.anim, { still: !In.queen.moving });
    label(g, A.t('lbl_queen'), qc.x, qc.y - qc.ry - 22);

    // игрок
    const P = E.player;
    G.drawAnt(g, p.x, p.y, p.ang, 0.85, 'worker', p.anim, { carry: P.carry, sub: P.carrySub, still: !p.moving });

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
    const col = { leaf: '#6fbf4a', mushroom: '#d9503f', nut: '#c08a50', nursery: '#e8dcb0', barracks: '#8c7c68', queen: '#b08a5a' };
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
