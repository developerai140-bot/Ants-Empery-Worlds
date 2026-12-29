(function (A) {
  'use strict';

  const Au = A.Audio = {
    ctx: null,
    sfxGain: null,
    musicGain: null,
    musicTimer: null,
    beat: 0,

    init: function () {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.5;
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.5;
        this.musicGain.connect(this.ctx.destination);
        this.startMusic();
      } catch (e) { this.ctx = null; }
    },

    on: function () { return this.ctx && A.state && A.state.settings.sound; },

    tone: function (freq, dur, type, vol, slide, delay) {
      if (!this.on()) return;
      const c = this.ctx, t0 = c.currentTime + (delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.sfxGain);
      o.start(t0); o.stop(t0 + dur + 0.02);
    },

    click:   function () { this.tone(520, 0.07, 'triangle', 0.16, 1.3); },
    pickup:  function () { this.tone(660, 0.09, 'sine', 0.18, 1.5); },
    deliver: function () { this.tone(523, 0.08, 'triangle', 0.18); this.tone(784, 0.12, 'triangle', 0.16, 1, 0.07); },
    bite:    function () { this.tone(180, 0.09, 'square', 0.12, 0.5); },
    hit:     function () { this.tone(120, 0.12, 'sawtooth', 0.14, 0.5); },
    hurt:    function () { this.tone(220, 0.22, 'sawtooth', 0.2, 0.45); },
    spawn:   function () { this.tone(440, 0.1, 'sine', 0.18); this.tone(660, 0.1, 'sine', 0.18, 1, 0.09); this.tone(880, 0.16, 'sine', 0.16, 1, 0.18); },
    up:      function () { this.tone(392, 0.1, 'triangle', 0.18); this.tone(523, 0.1, 'triangle', 0.18, 1, 0.09); this.tone(784, 0.2, 'triangle', 0.18, 1, 0.18); },
    win:     function () { this.tone(523, 0.12, 'triangle', 0.2); this.tone(659, 0.12, 'triangle', 0.2, 1, 0.1); this.tone(784, 0.12, 'triangle', 0.2, 1, 0.2); this.tone(1046, 0.25, 'triangle', 0.2, 1, 0.3); },
    // Гром: резкий «треск» и долгие перекатывающиеся раскаты (фильтрованный коричневый шум)
    thunder: function (dist) {
      if (!this.on()) return;
      dist = dist === undefined ? Math.random() : dist;
      const c = this.ctx, t0 = c.currentTime, dur = 3.8 + Math.random() * 2.8, sr = c.sampleRate;
      const crackLen = Math.floor(sr * 0.14), cb = c.createBuffer(1, crackLen, sr), cd = cb.getChannelData(0);
      for (let i = 0; i < crackLen; i++) cd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / crackLen, 2.2);
      const cs = c.createBufferSource(); cs.buffer = cb;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1100 - dist * 700;
      const cg = c.createGain(); cg.gain.value = 0.55 * (1 - dist * 0.6);
      cs.connect(hp); hp.connect(cg); cg.connect(this.sfxGain); cs.start(t0);
      const len = Math.floor(sr * dur), buf = c.createBuffer(1, len, sr), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.6; }   // коричневый шум
      const src = c.createBufferSource(); src.buffer = buf;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900 - dist * 520, t0); lp.frequency.exponentialRampToValueAtTime(70, t0 + dur);
      const g = c.createGain(), k = 1 - dist * 0.45;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.95 * k, t0 + 0.06);
      let t = t0 + 0.3;
      while (t < t0 + dur - 0.7) {                         // раскаты накатывают волнами
        g.gain.exponentialRampToValueAtTime((0.25 + Math.random() * 0.55) * k, t + 0.18);
        g.gain.exponentialRampToValueAtTime(0.07, t + 0.5 + Math.random() * 0.6);
        t += 0.55 + Math.random() * 0.8;
      }
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(lp); lp.connect(g); g.connect(this.sfxGain); src.start(t0);
    },
    die:     function () { this.tone(300, 0.5, 'sawtooth', 0.2, 0.25); },

    // Тихая фоновая музыка: пентатоника, редкие мягкие ноты и низкий пульс
    startMusic: function () {
      const self = this;
      const scale = [220, 262, 294, 330, 392, 440, 524, 588, 660];
      function note(freq, dur, vol, when) {
        const c = self.ctx, t0 = c.currentTime + when;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(self.musicGain);
        o.start(t0); o.stop(t0 + dur + 0.05);
      }
      this.musicTimer = setInterval(function () {
        if (!self.ctx || !A.state || !A.state.settings.music || self.ctx.state !== 'running') return;
        self.beat++;
        if (self.beat % 4 === 0) note(110, 2.4, 0.07, 0.05);
        if (Math.random() < 0.55) {
          const f = scale[Math.floor(Math.random() * scale.length)];
          note(f, 1.8, 0.045, 0.05);
          if (Math.random() < 0.25) note(f * 1.5, 1.4, 0.025, 0.3);
        }
      }, 650);
    },

    vibrate: function (ms) {
      try { if (navigator.vibrate && A.state && A.state.settings.sound) navigator.vibrate(ms); } catch (e) { /* ignore */ }
    }
  };
})(window.AWE);
