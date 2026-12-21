(function (A) {
  'use strict';

  const KEY = 'awe_save_v4', BAK = 'awe_save_v4_bak', PREFIX = 'AWE1.';
  const OLD_KEYS = ['awe_save_v2', 'awe_save_v2_bak'];   // сохранения до Alpha 0.4: прогресс обнуляется

  function guessLang() {
    const l = (navigator.language || 'en').toLowerCase();
    return (l.indexOf('ru') === 0 || l.indexOf('be') === 0 || l.indexOf('uk') === 0) ? 'ru' : 'en';
  }

  function defaults() {
    return {
      v: 4,
      res: { leaf: 0, nut: 0, mushroom: 0 },
      rooms: { leaf: 0, mushroom: 0, nut: 0, nursery: 1, barracks: 1 },
      build: { leaf: null, mushroom: null, nut: null },   // идёт строительство: { to, end, total }
      alloc: { leaf: 0, mushroom: 0, nut: 0 },            // сколько рабочих отправлено на каждый ресурс
      queue: [],
      stats: { leaf: 0, nut: 0, mushroom: 0, kills: 0, deaths: 0 },
      claimed: {},
      time: 0,
      rally: false,
      flags: {},
      workers: 0,
      soldiers: 0,
      spiderT: 300,      // секунд до возможного появления следующего существа
      spider: null,      // живое существо {x, y, hp}
      player: null,      // положение и состояние игрока
      nodes: null,       // ресурсы на карте
      savedAt: 0,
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

  function read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function clean(d) {
    if (!Array.isArray(d.queue)) d.queue = [];
    ['leaf', 'nut', 'mushroom'].forEach(function (k) {
      d.res[k] = Math.max(0, d.res[k] | 0);
      d.rooms[k] = Math.max(0, Math.min(10, d.rooms[k] | 0));
      d.alloc[k] = Math.max(0, d.alloc[k] | 0);
      const b = d.build[k];
      if (b && !(b.to > 0 && b.end > 0 && b.total > 0)) d.build[k] = null;
    });
    if (!(d.spiderT >= 0)) d.spiderT = 300;
    return d;
  }

  let dirty = false, lastSave = 0, sinceSave = 0;

  A.Save = {
    has: function () { return !!(read(KEY) || read(BAK)); },

    load: function () {
      const d = defaults();
      // Обновление 0.4 обнуляет весь прогресс. От старого сохранения оставляем только настройки (язык, звук).
      OLD_KEYS.forEach(function (k) {
        const old = read(k);
        if (old && isObj(old.settings)) merge(d.settings, old.settings);
        try { localStorage.removeItem(k); } catch (e) { /* ignore */ }
      });
      const saved = read(KEY) || read(BAK);       // если основная запись повреждена — берём копию
      if (saved && saved.v >= 4) merge(d, saved);
      return clean(d);
    },

    // Собираем текущее состояние игры и пишем в localStorage
    save: function () {
      const s = A.state;
      if (!s || !A.started) return false;
      let w = 0, so = 0;
      for (const a of A.Ent.ants) { if (a.kind === 'soldier') so++; else w++; }
      s.workers = w; s.soldiers = so;
      const P = A.Ent.player;
      const N = A.C.NEST, ins = A.inside;     // внутри муравейника сохраняем положение у входа
      s.player = { x: Math.round(ins ? N.x + 70 : P.x), y: Math.round(ins ? N.y : P.y), hp: Math.round(P.hp), carry: P.carry, carrySub: P.carrySub };
      s.nodes = A.World.nodes.map(function (n) {
        return { type: n.type, sub: n.sub, x: Math.round(n.x), y: Math.round(n.y), amount: n.amount, max: n.max };
      });
      const sp = A.Ent.spiders[0];
      s.spider = sp ? { x: Math.round(sp.x), y: Math.round(sp.y), hp: sp.hp } : null;
      s.savedAt = Date.now();
      try {
        const json = JSON.stringify(s);
        localStorage.setItem(KEY, json);
        localStorage.setItem(BAK, json);
        dirty = false; sinceSave = 0;
        return true;
      } catch (e) { return false; }         // приватный режим или нет места
    },

    // Помечает, что случилось что-то важное: сохраним через пару секунд
    mark: function () { dirty = true; },

    tick: function (dt) {
      sinceSave += dt; lastSave += dt;
      if ((dirty && sinceSave > 1.5) || sinceSave > 5) A.Save.save();
    },

    reset: function () {
      try { localStorage.removeItem(KEY); localStorage.removeItem(BAK); } catch (e) { /* ignore */ }
    },

    // Код сохранения: можно скопировать и перенести на другое устройство или сохранить на случай очистки браузера
    exportCode: function () {
      A.Save.save();
      try { return PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(A.state)))); } catch (e) { return ''; }
    },

    importCode: function (text) {
      try {
        let t = String(text || '').trim();
        if (t.indexOf(PREFIX) === 0) t = t.slice(PREFIX.length);
        const obj = JSON.parse(decodeURIComponent(escape(atob(t))));
        if (!isObj(obj) || !isObj(obj.res) || !isObj(obj.rooms) || !(obj.v >= 4)) return false;
        const d = clean(merge(defaults(), obj));
        const json = JSON.stringify(d);
        localStorage.setItem(KEY, json);
        localStorage.setItem(BAK, json);
        return true;
      } catch (e) { return false; }
    }
  };
})(window.AWE);
