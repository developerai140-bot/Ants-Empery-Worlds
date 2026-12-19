(function (A) {
  'use strict';

  const C = A.C, W = A.World, E = A.Ent, N = C.NEST;
  const TAU = Math.PI * 2;

  const canvas = document.getElementById('game');
  const g = canvas.getContext('2d');
  const mini = document.getElementById('mini');
  const mg = mini.getContext('2d');

  const cam = A.cam = { x: N.x, y: N.y, z: 1, w: 360, h: 640, dpr: 1, vw: 360, vh: 640 };
  let groundPat = null;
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

  A.resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    cam.dpr = dpr; cam.w = w; cam.h = h;
    cam.z = Math.max(0.7, Math.min(w, h) / 460);
    cam.vw = w / cam.z; cam.vh = h / cam.z;
    const ms = 92;
    mini.width = ms * dpr; mini.height = ms * dpr;
    mini.style.width = ms + 'px'; mini.style.height = ms + 'px';
  };

  A.updateCamera = function (dt, snap) {
    const P = E.player;
    const k = snap ? 1 : Math.min(1, dt * 8);
    cam.x += (P.x - cam.x) * k;
    cam.y += (P.y - cam.y) * k;
    const hx = Math.min(cam.vw / 2, C.WORLD / 2), hy = Math.min(cam.vh / 2, C.WORLD / 2);
    cam.x = Math.max(hx, Math.min(C.WORLD - hx, cam.x));
    cam.y = Math.max(hy, Math.min(C.WORLD - hy, cam.y));
  };

  // ---------- предметы ----------
  function drawItem(t, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (t === 'leaf') {
      g.rotate(0.6);
      g.fillStyle = '#3f9a3a';
      g.beginPath(); g.ellipse(0, 0, 10, 5.5, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)';
      g.beginPath(); g.ellipse(-1, -1.5, 7, 2, 0, 0, TAU); g.fill();
      g.strokeStyle = '#1f6a25'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke();
    } else if (t === 'nut') {
      g.fillStyle = '#9a6a3a';
      g.beginPath(); g.ellipse(0, 1, 7.5, 8.5, 0, 0, TAU); g.fill();
      g.fillStyle = '#6e4521';
      g.beginPath(); g.ellipse(0, -5, 7, 4, 0, Math.PI, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.28)';
      g.beginPath(); g.ellipse(-2.5, 2, 1.8, 3.4, 0, 0, TAU); g.fill();
    } else {
      g.fillStyle = '#e8dcc0';
      g.fillRect(-2.4, -1, 4.8, 8);
      g.fillStyle = '#d0402e';
      g.beginPath(); g.ellipse(0, -1, 9, 7, 0, Math.PI, TAU); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(-3.5, -4.5, 1.4, 0, TAU); g.arc(2.5, -6, 1.2, 0, TAU); g.arc(4.5, -2.8, 1, 0, TAU); g.fill();
    }
    g.restore();
  }

  // ---------- муравей ----------
  const LOOKS = {
    worker:  { body: '#1b1818', leg: '#2d2727', head: 3.5 },
    soldier: { body: '#5b1d13', leg: '#3c140d', head: 4.6 },
    player:  { body: '#241d19', leg: '#352c27', head: 3.7 }
  };

  function drawAnt(x, y, ang, sc, look, anim, o) {
    o = o || {};
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(sc, sc);
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath(); g.ellipse(1, 2.5, 12, 6, 0, 0, TAU); g.fill();

    // лапки
    g.strokeStyle = look.leg; g.lineWidth = 1.3; g.lineCap = 'round';
    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < 3; i++) {
        const ph = anim + i * 2.1 + (s > 0 ? Math.PI : 0);
        const sw = o.still ? 0 : Math.sin(ph) * 2.4;
        const ox = -1 + i * 2.4;
        g.beginPath();
        g.moveTo(ox, 0);
        g.lineTo(ox + (i - 1) * 2 + sw * 0.5, s * 5.2);
        g.lineTo(ox + (i - 1) * 4.5 + sw, s * 9);
        g.stroke();
      }
    }
    // усики
    const wig = Math.sin(anim * 0.8) * 0.8;
    g.beginPath();
    g.moveTo(8.5, -1.5); g.lineTo(12.5, -4.2 + wig); g.lineTo(15, -3.4 + wig);
    g.moveTo(8.5, 1.5); g.lineTo(12.5, 4.2 - wig); g.lineTo(15, 3.4 - wig);
    g.stroke();

    const body = o.flash ? '#ffdcd5' : look.body;
    g.fillStyle = body;
    g.beginPath(); g.ellipse(-7, 0, 6.2, 4.6, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(0, 0, 3.4, 2.9, 0, 0, TAU); g.fill();
    g.fillRect(-2, -0.9, -3, 1.8);
    g.beginPath(); g.ellipse(6.8, 0, 3.7, look.head - 0.4, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.beginPath(); g.ellipse(-8, -1.6, 3.6, 1.5, 0, 0, TAU); g.fill();

    if (o.mark) { // янтарная метка игрока
      g.fillStyle = '#f2b441';
      g.beginPath(); g.ellipse(-7.5, 0, 2.2, 1.7, 0, 0, TAU); g.fill();
    }
    if (o.soldier || o.bite) { // жвалы
      const open = o.bite ? 1.8 : 0.6;
      g.strokeStyle = look.leg; g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(9.6, -1.4); g.lineTo(13, -2.2 - open); g.lineTo(13.6, -0.3);
      g.moveTo(9.6, 1.4); g.lineTo(13, 2.2 + open); g.lineTo(13.6, 0.3);
      g.stroke();
    }
    if (o.carry) drawItem(o.carry, 13, 0, 0.62);
    g.restore();
  }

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
  function drawGround(time) {
    const x0 = cam.x - cam.vw / 2, y0 = cam.y - cam.vh / 2;
    g.fillStyle = '#1f2c16';
    g.fillRect(x0 - 4, y0 - 4, cam.vw + 8, cam.vh + 8);
    if (!groundPat) groundPat = makeGround();
    g.fillStyle = groundPat;
    g.fillRect(0, 0, C.WORLD, C.WORLD);

    // земляные пятна
    for (const p of W.patches) {
      if (Math.abs(p.x - cam.x) > cam.vw / 2 + 120 || Math.abs(p.y - cam.y) > cam.vh / 2 + 120) continue;
      g.fillStyle = 'rgba(112,82,46,.2)';
      g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.ry, p.a, 0, TAU); g.fill();
    }

    // край карты
    g.strokeStyle = '#3b2a1a'; g.lineWidth = 28;
    g.strokeRect(-14, -14, C.WORLD + 28, C.WORLD + 28);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 6;
    g.strokeRect(14, 14, C.WORLD - 28, C.WORLD - 28);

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

  function inView(x, y, m) {
    return Math.abs(x - cam.x) < cam.vw / 2 + m && Math.abs(y - cam.y) < cam.vh / 2 + m;
  }

  function drawDecor() {
    g.lineCap = 'round';
    for (const t of W.tufts) {
      if (!inView(t.x, t.y, 20)) continue;
      g.strokeStyle = '#2f6a2a'; g.lineWidth = 1.4;
      g.beginPath();
      for (let i = -1; i <= 1; i++) {
        g.moveTo(t.x + i * 2.2 * t.s, t.y);
        g.lineTo(t.x + i * 4.2 * t.s + Math.cos(t.a) * 2, t.y - 8 * t.s);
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

  function drawNest(time) {
    // зона безопасности
    g.strokeStyle = 'rgba(255,240,170,.22)'; g.lineWidth = 2;
    g.setLineDash([10, 12]);
    g.beginPath(); g.arc(N.x, N.y, C.SAFE_R, 0, TAU); g.stroke();
    g.setLineDash([]);

    const grad = g.createRadialGradient(N.x - 8, N.y - 10, 6, N.x, N.y, N.r + 26);
    grad.addColorStop(0, '#9a6a3c'); grad.addColorStop(0.7, '#6f4826'); grad.addColorStop(1, '#4b2f18');
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.beginPath(); g.ellipse(N.x + 4, N.y + 8, N.r + 28, N.r + 20, 0, 0, TAU); g.fill();
    g.fillStyle = grad;
    g.beginPath(); g.arc(N.x, N.y, N.r + 24, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(40,24,10,.45)'; g.lineWidth = 2;
    for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(N.x, N.y, N.r + 24 - i * 9, 0, TAU); g.stroke(); }
    // входы
    g.fillStyle = '#1b0f07';
    g.beginPath(); g.ellipse(N.x, N.y, 20, 15, 0, 0, TAU); g.fill();
    g.fillStyle = '#2b190c';
    g.beginPath(); g.ellipse(N.x - 2, N.y - 2, 13, 9, 0, 0, TAU); g.fill();
    // комочки земли
    g.fillStyle = '#85582f';
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.3, r = N.r + 4 + (i % 3) * 5;
      g.beginPath(); g.arc(N.x + Math.cos(a) * r, N.y + Math.sin(a) * r, 3 + (i % 2) * 2, 0, TAU); g.fill();
    }
  }

  function drawNodes(time) {
    for (const n of W.nodes) {
      if (!inView(n.x, n.y, 20)) continue;
      const bob = Math.sin(time * 2 + n.bob) * 0.8;
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.beginPath(); g.ellipse(n.x, n.y + 7, 8, 3.2, 0, 0, TAU); g.fill();
      drawItem(n.type, n.x, n.y + bob, 1);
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
    const k = mini.width / C.WORLD;
    mg.setTransform(1, 0, 0, 1, 0, 0);
    mg.clearRect(0, 0, mini.width, mini.height);
    mg.fillStyle = '#3d5f27';
    mg.fillRect(0, 0, mini.width, mini.height);
    mg.fillStyle = '#2f8aa0';
    for (const p of W.ponds) { mg.beginPath(); mg.arc(p.x * k, p.y * k, p.r * k, 0, TAU); mg.fill(); }
    mg.fillStyle = '#7a5230';
    mg.beginPath(); mg.arc(N.x * k, N.y * k, 6 * cam.dpr, 0, TAU); mg.fill();
    const cols = { leaf: '#8be36a', nut: '#d9a066', mushroom: '#ff6b57' };
    for (const n of W.nodes) { mg.fillStyle = cols[n.type]; mg.fillRect(n.x * k - 1, n.y * k - 1, 2 * cam.dpr * 0.8, 2 * cam.dpr * 0.8); }
    for (const a of E.ants) {
      mg.fillStyle = a.kind === 'soldier' ? '#ff8a5c' : '#101010';
      mg.beginPath(); mg.arc(a.x * k, a.y * k, 1.8 * cam.dpr, 0, TAU); mg.fill();
    }
    mg.fillStyle = '#c9c9d4';
    for (const s of E.spiders) { if (s.state === 'dead') continue; mg.beginPath(); mg.arc(s.x * k, s.y * k, 3.4 * cam.dpr, 0, TAU); mg.fill(); }
    const P = E.player;
    mg.fillStyle = '#fff'; mg.strokeStyle = '#000'; mg.lineWidth = 1;
    mg.beginPath(); mg.arc(P.x * k, P.y * k, 3 * cam.dpr, 0, TAU); mg.fill(); mg.stroke();
  }

  A.render = function (time) {
    g.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
    g.fillStyle = '#1f2c16';
    g.fillRect(0, 0, cam.w, cam.h);

    g.setTransform(cam.dpr * cam.z, 0, 0, cam.dpr * cam.z, -(cam.x - cam.vw / 2) * cam.z * cam.dpr, -(cam.y - cam.vh / 2) * cam.z * cam.dpr);

    drawGround(time);
    drawDecor();
    drawNest(time);
    drawNodes(time);

    // муравьи
    for (const a of E.ants) {
      if (!inView(a.x, a.y, 30)) continue;
      const sol = a.kind === 'soldier';
      drawAnt(a.x, a.y, a.ang, sol ? 1.1 : 0.95, sol ? LOOKS.soldier : LOOKS.worker, a.anim,
        { carry: a.carry, flash: a.flash > 0, soldier: sol, still: a.state === 'gather' && false });
      if (sol && a.hp < a.maxhp) hpBar(a.x, a.y - 14, 18, a.hp / a.maxhp, '#ff8a5c');
      if (!sol && a.hp < a.maxhp) hpBar(a.x, a.y - 12, 14, a.hp / a.maxhp, '#ff8a5c');
    }

    // пауки
    for (const s of E.spiders) {
      if (s.state === 'dead') continue;
      if (!inView(s.x, s.y, 50)) continue;
      drawSpider(s);
      if (s.hp < s.maxhp) hpBar(s.x, s.y - 34, 30, s.hp / s.maxhp, '#ff5a4a');
      if (s.state === 'chase') {
        g.textAlign = 'center';
        g.font = 'bold 20px system-ui, sans-serif';
        g.lineWidth = 4; g.strokeStyle = '#000'; g.fillStyle = '#ff3b30';
        g.strokeText('!', s.x, s.y - 42); g.fillText('!', s.x, s.y - 42);
      }
    }

    // игрок
    const P = E.player;
    g.fillStyle = 'rgba(255,240,170,.22)';
    g.beginPath(); g.arc(P.x, P.y, 17, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,240,170,.7)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(P.x, P.y, 17, 0, TAU); g.stroke();
    drawAnt(P.x, P.y, P.ang, 1.25, LOOKS.player, P.anim,
      { carry: P.carry, flash: P.flash > 0, mark: true, bite: P.bitet > 0, soldier: true, still: !P.moving });
    if (P.hp < P.maxhp) hpBar(P.x, P.y - 22, 26, P.hp / P.maxhp, '#6fe36a');
    if (P.gnode && P.gather > 0) {
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 4;
      g.beginPath(); g.arc(P.gnode.x, P.gnode.y, 14, 0, TAU); g.stroke();
      g.strokeStyle = '#ffd56b'; g.lineWidth = 3;
      g.beginPath(); g.arc(P.gnode.x, P.gnode.y, 14, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, P.gather)); g.stroke();
    }

    drawFx();
    drawNight();

    miniFrame++;
    if (miniFrame % 4 === 0) drawMini();
  };
})(window.AWE);
