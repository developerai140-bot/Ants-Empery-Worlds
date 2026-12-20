(function (A) {
  'use strict';

  const KEY = 'awe_save_v2';

  function guessLang() {
    const l = (navigator.language || 'en').toLowerCase();
    return (l.indexOf('ru') === 0 || l.indexOf('be') === 0 || l.indexOf('uk') === 0) ? 'ru' : 'en';
  }

  function defaults() {
    return {
      res: { leaf: 0, nut: 0, mushroom: 0 },
      rooms: { storage: 1, nursery: 1, barracks: 1 },
      queue: [],
      stats: { leaf: 0, nut: 0, mushroom: 0, kills: 0, deaths: 0 },
      claimed: {},
      time: 0,
      rally: false,
      flags: {},
      workers: 0,
      soldiers: 0,
      settings: { lang: guessLang(), sound: true, music: true, fullscreen: true }
    };
  }

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  function merge(dst, src) {
    for (const k in src) {
      if (isObj(src[k]) && isObj(dst[k])) merge(dst[k], src[k]);
      else if (src[k] !== undefined && src[k] !== null) dst[k] = src[k];
    }
    return dst;
  }

  A.Save = {
    has: function () {
      try { return !!localStorage.getItem(KEY); } catch (e) { return false; }
    },
    load: function () {
      const d = defaults();
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) merge(d, JSON.parse(raw));
      } catch (e) { /* повреждённое сохранение игнорируем */ }
      if (!Array.isArray(d.queue)) d.queue = [];
      return d;
    },
    save: function () {
      const s = A.state;
      if (!s || !A.started) return;
      let w = 0, so = 0;
      for (const a of A.Ent.ants) { if (a.kind === 'soldier') so++; else w++; }
      s.workers = w;
      s.soldiers = so;
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* приватный режим */ }
    },
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    }
  };
})(window.AWE);
