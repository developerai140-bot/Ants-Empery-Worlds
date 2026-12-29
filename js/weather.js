(function (A) {
  'use strict';

  // Погода: ясно, облачно, дождь, гроза. Туман — отдельный слой: бывает сам по себе и вместе с дождём.
  // Только на поверхности.
  const TAU = Math.PI * 2;
  const Wt = A.Weather = {
    cur: 'clear', prev: 'clear', kc: 1, kp: 0, timer: 70, wind: 0.1,
    fogT: 0, fogK: 0,                                   // туман: цель и текущая плотность
    flash: 0, flashAge: 0, flashDur: 0,                 // вспышка молнии: сколько ещё держится
    drops: [], ripples: [], last: 0
  };
  const WIND = { clear: 0.1, cloudy: 0.35, rain: 0.6, storm: 1.5, fog: 0.05 };
  const NEXT = {
    clear:  { cloudy: 0.45, fog: 0.25, rain: 0.3 },
    cloudy: { clear: 0.4, rain: 0.4, fog: 0.1, storm: 0.1 },
    rain:   { cloudy: 0.4, clear: 0.25, storm: 0.25, fog: 0.1 },
    storm:  { rain: 0.6, cloudy: 0.3, clear: 0.1 },
    fog:    { clear: 0.55, cloudy: 0.35, rain: 0.1 }
  };

  function pick(from) {
    let r = Math.random();
    const m = NEXT[from];
    for (const k in m) { if (r < m[k]) return k; r -= m[k]; }
    return 'clear';
  }

  Wt.fogLevel = function () { return Wt.fogK; };

  Wt.set = function (type, silent) {
    if (type === Wt.cur) return;
    Wt.prev = Wt.cur; Wt.kp = 1; Wt.cur = type; Wt.kc = 0;
    // во время дождя может появиться и туман
    Wt.fogT = type === 'fog' ? 1 : ((type === 'rain' || type === 'storm') && Math.random() < 0.4 ? 1 : 0);
    if (!silent && !A.inside) {
      A.UI.toast(A.t('weather_' + type));
      if (type !== 'fog' && Wt.fogT) A.UI.toast(A.t('weather_fog'));
    }
  };

  Wt.icon = function () {
    if (Wt.cur === 'rain') return Wt.fogT ? '🌧️' : '🌧️';
    if (Wt.cur === 'storm') return '⛈️';
    if (Wt.fogK > 0.5) return '🌫️';
    if (Wt.cur === 'cloudy') return '⛅';
    return A.night > 0.5 ? '🌙' : '☀️';
  };

  // Молния: вспышка держится случайное время от 30 мс до 5 с, гром приходит с задержкой
  Wt.strike = function () {
    Wt.flashDur = 0.03 + Math.random() * 4.97;
    Wt.flashAge = 0; Wt.flash = 1;
    const dist = Math.random();
    setTimeout(function () { A.Audio.thunder(dist); }, 150 + dist * 1500);
  };

  Wt.update = function (dt) {
    Wt.timer -= dt;
    if (Wt.timer <= 0) { Wt.set(pick(Wt.cur)); Wt.timer = 110 + Math.random() * 170; }
    Wt.kc = Math.min(1, Wt.kc + dt / 6);
    Wt.kp = Math.max(0, Wt.kp - dt / 6);
    Wt.fogK += Math.max(-1, Math.min(1, Wt.fogT - Wt.fogK)) * Math.min(1, dt / 6);
    const tw = WIND[Wt.cur] * Wt.kc + WIND[Wt.prev] * (1 - Wt.kc);
    Wt.wind += (tw - Wt.wind) * Math.min(1, dt * 0.6);
    // молнии бьют в случайные моменты, а не по расписанию (иногда сериями)
    if (Wt.cur === 'storm' && Wt.kc > 0.3 && Wt.flash <= 0 && Math.random() < dt * 0.14) {
      Wt.strike();
      if (Math.random() < 0.25) setTimeout(Wt.strike, 120 + Math.random() * 500);
    }
    if (Wt.flash > 0) { Wt.flashAge += dt; if (Wt.flashAge >= Wt.flashDur) Wt.flash = 0; }
  };

  function ensureDrops(n, w, h) {
    while (Wt.drops.length < n) Wt.drops.push({ x: Math.random() * w, y: Math.random() * h, v: 0.8 + Math.random() * 0.6, l: 0.6 + Math.random() * 0.7 });
  }

  function layer(g, cam, type, k, t, dt) {
    if (k <= 0.01) return;
    const w = cam.w * cam.dpr, h = cam.h * cam.dpr, d = cam.dpr;
    if (type === 'cloudy' || type === 'rain' || type === 'storm') {
      const dark = type === 'cloudy' ? 0.16 : (type === 'rain' ? 0.26 : 0.4);
      g.fillStyle = 'rgba(55,68,86,' + (dark * k) + ')'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {                                         // тени от облаков плывут по земле
        const x = ((t * (14 + i * 5) + i * 480 - cam.x * 0.3 * d) % (w + 900)) - 450, y = (i * 0.27 + 0.1) * h + Math.sin(t * 0.2 + i) * 30 * d;
        const rg = g.createRadialGradient(x, y, 0, x, y, 280 * d);
        rg.addColorStop(0, 'rgba(20,30,45,' + (0.22 * k) + ')'); rg.addColorStop(1, 'rgba(20,30,45,0)');
        g.fillStyle = rg; g.fillRect(x - 300 * d, y - 300 * d, 600 * d, 600 * d);
      }
    }
    if (type === 'rain' || type === 'storm') {
      const n = Math.round((type === 'storm' ? 380 : 200) * k);
      ensureDrops(n, w, h);
      const slant = 0.28 + Wt.wind * 0.18, sp = (type === 'storm' ? 1500 : 1000) * d;
      g.strokeStyle = 'rgba(205,222,255,' + (0.4 * Math.min(1, k + 0.1)) + ')'; g.lineWidth = 1.2 * d; g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const q = Wt.drops[i];
        q.y += sp * q.v * dt; q.x += sp * q.v * dt * slant * 0.5;
        if (q.y > h + 20) { q.y = -20 - Math.random() * 60; q.x = Math.random() * w; }
        if (q.x > w + 20) q.x = -20;
        g.moveTo(q.x, q.y); g.lineTo(q.x - slant * 14 * d * q.l, q.y - 14 * d * q.l * 1.6);
      }
      g.stroke();
      if (Math.random() < 0.6 * k) Wt.ripples.push({ x: Math.random() * w, y: Math.random() * h, r: 1, a: 0.5 });
      g.lineWidth = 1 * d;
      for (let i = Wt.ripples.length - 1; i >= 0; i--) {
        const r = Wt.ripples[i]; r.r += 26 * d * dt; r.a -= dt * 1.1;
        if (r.a <= 0) { Wt.ripples.splice(i, 1); continue; }
        g.strokeStyle = 'rgba(220,235,255,' + r.a + ')';
        g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.45, 0, 0, TAU); g.stroke();
      }
    }
    if (type === 'fog') {                                                   // туман: вокруг игрока чуть яснее
      const rg = g.createRadialGradient(w / 2, h / 2, 60 * d * cam.z, w / 2, h / 2, Math.max(w, h) * 0.62);
      rg.addColorStop(0, 'rgba(225,232,234,' + (0.12 * k) + ')'); rg.addColorStop(1, 'rgba(225,232,234,' + (0.72 * k) + ')');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) {
        const x = ((t * (8 + i * 4) + i * 600) % (w + 800)) - 400, y = (0.2 + i * 0.3) * h;
        const fg = g.createRadialGradient(x, y, 0, x, y, 320 * d);
        fg.addColorStop(0, 'rgba(240,244,245,' + (0.25 * k) + ')'); fg.addColorStop(1, 'rgba(240,244,245,0)');
        g.fillStyle = fg; g.fillRect(x - 340 * d, y - 340 * d, 680 * d, 680 * d);
      }
    }
  }

  Wt.draw = function (g, cam, t) {
    if (A.inside) return;
    const dt = Math.min(0.1, Math.max(0, t - Wt.last)); Wt.last = t;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (Wt.prev !== 'fog') layer(g, cam, Wt.prev, Wt.kp, t, dt);
    if (Wt.cur !== 'fog') layer(g, cam, Wt.cur, Wt.kc, t, dt);
    layer(g, cam, 'fog', Wt.fogK, t, dt);
    if (Wt.flash > 0) {                                                      // вспышка: гаснет к концу, чуть мерцает
      const k = Wt.flashAge / Wt.flashDur, fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      const a = 0.7 * fade * (0.82 + Math.random() * 0.18);
      g.fillStyle = 'rgba(235,240,255,' + a + ')'; g.fillRect(0, 0, cam.w * cam.dpr, cam.h * cam.dpr);
    }
  };
})(window.AWE);
