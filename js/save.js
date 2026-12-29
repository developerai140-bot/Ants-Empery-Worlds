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
      v: 7,
      res: { leaf: 0, nut: 0, mushroom: 0 },
      rooms: { leaf: 0, mushroom: 0, nut: 0, queen: 1, nursery: 0 },
      build: { leaf: null, mushroom: null, nut: null, queen: null, nursery: null },   // идёт строительство: { to, end, total }
      alloc: { leaf: 0, mushroom: 0, nut: 0 },            // сколько рабочих отправлено на каждый ресурс
      larvae: [],        // личинки: { id, kind, t, total, loc: 'floor'|'nursery', x, y }
      larvaId: 1,
      ants: [],          // муравьи: { k: 'worker'|'soldier', h: 'q' (комната королевы) | 's' (поверхность) }
      seenLog: '',       // версия, журнал которой игрок уже открывал
      stats: { leaf: 0, nut: 0, mushroom: 0, kills: 0, deaths: 0 },
      claimed: {},
      time: 0,
      rally: false,
      flags: {},
      creature: null,    // живое существо { type, x, y, hp }
      creatureEnd: 0,    // когда (мс) появится следующее существо; 0 — сразу
      red: { alive: true, end: 0 },   // колония красных муравьёв: жива или когда возродится (мс)
      player: null,      // положение и состояние игрока
      nodes: null,       // ресурсы на карте
      savedAt: 0,
      settings: { lang: guessLang(), sound: true, music: true, fullscreen: true, zoom: 1, zoomOn: true }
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

  // Обновление 0.5: обнуляем только муравьёв (и старые комнаты), остальной прогресс остаётся
  function migrate(d) {
    if (d.v < 5) {
      d.ants = []; d.larvae = []; d.larvaId = 1;
      d.alloc = { leaf: 0, mushroom: 0, nut: 0 };
      d.rooms.queen = 1; d.rooms.nursery = 0; delete d.rooms.barracks; delete d.rooms.storage;
      d.build.queen = null; d.build.nursery = null;
      delete d.queue; delete d.workers; delete d.soldiers;
      d.v = 5;
    }
    return d;
  }

  function migrate6(d) {
    if (d.v < 6) {
      d.nodes = null;                      // ресурсы создаются заново: часть из них теперь захвачена красными муравьями
      d.creature = null; d.creatureEnd = 0;
      d.claimed = {};                      // старые задания удалены
      d.red = { alive: true, end: 0 };
      delete d.spider; delete d.spiderT;
      d.v = 6;
    }
    return d;
  }

  function migrate7(d) {
    if (d.v < 7) { d.claimed = {}; d.v = 7; }          // задания теперь на каждый уровень каждой комнаты
    return d;
  }

  function clean(d) {
    migrate(d);
    migrate6(d);
    migrate7(d);
    if (!Array.isArray(d.larvae)) d.larvae = [];
    if (!Array.isArray(d.ants)) d.ants = [];
    d.rooms.queen = Math.max(1, Math.min(5, d.rooms.queen | 0));
    d.rooms.nursery = Math.max(0, Math.min(10, d.rooms.nursery | 0));
    ['queen', 'nursery'].forEach(function (k) { const b = d.build[k]; if (b && !(b.to > 0 && b.end > 0 && b.total > 0)) d.build[k] = null; });
    ['leaf', 'nut', 'mushroom'].forEach(function (k) {
      d.res[k] = Math.max(0, d.res[k] | 0);
      d.rooms[k] = Math.max(0, Math.min(10, d.rooms[k] | 0));
      d.alloc[k] = Math.max(0, d.alloc[k] | 0);
      const b = d.build[k];
      if (b && !(b.to > 0 && b.end > 0 && b.total > 0)) d.build[k] = null;
    });
    if (!(d.creatureEnd >= 0)) d.creatureEnd = 0;
    if (!d.red || typeof d.red.alive !== 'boolean') d.red = { alive: true, end: 0 };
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
      if (saved && saved.v >= 4) merge(d, saved);          // v4 (Alpha 0.4) переносим: сбрасываются только муравьи
      return clean(d);
    },

    // Собираем текущее состояние игры и пишем в localStorage
    save: function () {
      const s = A.state;
      if (!s || !A.started) return false;
      s.ants = A.Ent.ants.map(function (a) { return { k: a.kind, h: a.home }; });
      // личинку в руках кладём на пол: в сохранении её никто не несёт
      if (A.Ent.player.carry === 'larva') { const lv = s.larvae.find(function (l) { return l.id === A.Ent.player.carrySub; }); if (lv) lv.held = false; }
      const P = A.Ent.player;
      const N = A.C.NEST, ins = A.inside;     // внутри муравейника сохраняем положение у входа
      const lc = P.carry === 'larva';
      s.player = { x: Math.round(ins ? N.x + 70 : P.x), y: Math.round(ins ? N.y : P.y), hp: Math.round(P.hp), carry: lc ? null : P.carry, carrySub: lc ? null : P.carrySub };
      s.nodes = A.World.nodes.map(function (n) {
        return { type: n.type, sub: n.sub, x: Math.round(n.x), y: Math.round(n.y), amount: n.amount, max: n.max, cap: n.cap ? 1 : 0, mk: n.marked ? 1 : 0 };
      });
      const sp = A.Ent.spiders[0];
      s.creature = sp ? { type: sp.type, x: Math.round(sp.x), y: Math.round(sp.y), hp: sp.hp } : null;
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
