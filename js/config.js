window.AWE = window.AWE || {};
(function (A) {
  'use strict';
  var C_CAP;

  A.VERSION = 'Alpha 0.7';

  A.C = {
    // Мир — остров неправильной формы посреди воды: радиус зависит от угла (см. shapeR)
    CENTER: { x: 3000, y: 2400 },
    SHAPE:  { sx: 2100, sy: 1600 },
    NEST: { x: 2940, y: 2450, r: 52 },
    SAFE_R: 190,          // пауки не заходят в эту зону вокруг гнезда (она невидимая)
    DAY_LEN: 300,         // секунд в сутках
    MAX_LEVEL: 10,
    ITEM_SCALE: 6.3,      // размер ресурсов на карте (в 3 раза крупнее, чем в 0.3)

    // Малые водоёмы разной формы: смещение от центра карты, полуоси, поворот, зерно формы
    PONDS_REL: [
      { dx: -1000, dy: -520, rx: 150, ry: 95,  rot: 0.5,  seed: 11 },
      { dx: 900,   dy: -680, rx: 115, ry: 80,  rot: -0.4, seed: 12 },
      { dx: 760,   dy: 700,  rx: 165, ry: 100, rot: 0.2,  seed: 13 },
      { dx: -1060, dy: 500,  rx: 100, ry: 70,  rot: 0.9,  seed: 14 },
      { dx: -160,  dy: -900, rx: 125, ry: 72,  rot: 0.1,  seed: 15 },
      { dx: 40,    dy: 860,  rx: 95,  ry: 90,  rot: 0,    seed: 16 },
      { dx: 1300,  dy: 40,   rx: 85,  ry: 130, rot: 0.3,  seed: 17 },
      { dx: -520,  dy: -230, rx: 72,  ry: 48,  rot: 0.7,  seed: 18 },
      { dx: 430,   dy: -330, rx: 78,  ry: 56,  rot: 1.2,  seed: 19 }
    ],

    // Сколько ресурсов лежит на карте одновременно (всего 4) и где они появляются
    LIMITS: { leaf: 2, nut: 1, mushroom: 1 },
    NODE_RING: { min: 480, max: 1100 },
    NODE_RESPAWN: 8,                       // секунд до появления нового ресурса
    // Сколько раз можно добыть один ресурс до исчерпания
    AMOUNT: { nut: [300, 1000], mushroom: [300, 1000] },
    // Виды листьев: шанс появления и сколько раз можно добыть
    LEAVES: [
      { id: 'pine',  chance: 0.50, min: 300, max: 450 },
      { id: 'birch', chance: 0.35, min: 450, max: 700 },
      { id: 'maple', chance: 0.15, min: 700, max: 1000 }
    ],
    // Радиус хитбокса ресурса (кнопка «Собирать» появляется, когда игрок его касается)
    // Виды грибов: шанс появления и сколько раз можно добыть (как у листьев)
    MUSHROOMS: [
      { id: 'amanita',  chance: 0.50, min: 300, max: 450 },
      { id: 'leccinum', chance: 0.35, min: 450, max: 700 },
      { id: 'boletus',  chance: 0.15, min: 700, max: 1000 }
    ],
    HIT_R: { pine: 54, birch: 51, maple: 57, nut: 51, amanita: 57, leccinum: 57, boletus: 60 },

    // Скорости: игрок 121,5 (на 10% меньше, чем в 0.5); рабочий на 10% медленнее игрока; солдат на 5% медленнее
    PLAYER:  { speed: 121.5, hp: 60, gatherTime: 5, radius: 7 },        // игрок добывает 5 секунд
    WORKER:  { speed: 109.35, hp: 12, gather: 10 },                     // рабочий — 10 секунд
    SOLDIER: { speed: 115.4, hpBase: 30, hpPerLv: 8, dmgBase: 6, dmgPerLv: 2, cd: 0.7, sight: 260, cap: 50, rally: 10 },   // всего солдат до 50, созвать можно 10
    // Существа: на карте одно, новое появляется через 12 часов после того, как предыдущее убито
    CREATURE: { interval: 12 * 3600, alert: 3, cool: 1.5, fast: 1.1, leash: 700 },
    CREATURES: {
      dwarf:     { group: 'arachnid',  hunter: true,  hp: 12, vision: 190, chase: 300, reach: 20, reward: 2, wander: 40, w: 0.40, scale: 1.35 },
      centipede: { group: 'centipede', hunter: true,  hp: 60, vision: 230, chase: 340, reach: 34, reward: 5, wander: 55, w: 0.35, scale: 1.0 },
      worm:      { group: 'worm',      hunter: false, hp: 8,  vision: 0,   chase: 0,   reach: 0,  reward: 1, wander: 14, w: 0.25, scale: 1.5 }
    },

    // Колония красных муравьёв: держит два источника (лист и орех). Королеву убили — вся колония гибнет и возрождается через сутки
    RED: {
      dx: -1450, dy: 0, r: 46, respawn: 24 * 3600, workers: 4, soldiers: 2, queenHp: 150,
      aggro: 190, alert: 0.8, leash: 520, ring: [330, 430], reward: 25,
      worker:  { hp: 14, dmg: 3, cd: 1.0, speed: 95 },
      soldier: { hp: 40, dmg: 7, cd: 0.9, speed: 105 },
      queen:   { dmg: 5, cd: 1.2 }
    },
    ZOOM: { min: 0.6, max: 2.2 },

    // Камеры хранения: вместимость по уровням (0 — не построена)
    CAP: [0, 25, 50, 100, 200, 500, 1000, 2000, 3000, 4000, 5000],
    // Стоимость и время строительства уровней 1..10
    STORE: {
      leaf:     { res: ['mushroom'],         cost: [10, 25, 50, 100, 200, 500, 1000, 2000, 3000, 4000], time: [10, 30, 60, 150, 300, 600, 1200, 1800, 2400, 3000] },
      mushroom: { res: ['leaf'],             cost: [0, 10, 25, 50, 100, 200, 500, 1000, 2000, 3000],    time: [1, 10, 30, 60, 150, 300, 600, 1200, 1800, 2400] },
      nut:      { res: ['leaf', 'mushroom'], cost: [5, 15, 25, 50, 100, 250, 500, 1000, 2500, 5000],    time: [30, 60, 150, 300, 600, 1200, 1800, 2400, 3000, 3600] }
    },

    // Камера королевы (1 уровень есть с начала игры): стоимость в орехах, время (сек), лимит рабочих, уровень солдат (0 — закрыты)
    QUEEN: { cost: [0, 25, 50, 75, 100], time: [0, 600, 1800, 3600, 9000], workers: [5, 10, 20, 40, 50], soldierLv: [0, 1, 2, 3, 4] },
    // Ясли: стоимость в орехах, время (сек), мест для личинок, прибавка к скорости вылупления (%)
    NURSERY: {
      cost:  [10, 25, 50, 100, 200, 500, 1000, 2000, 4000, 5000],
      time:  [300, 600, 1200, 1800, 2400, 3000, 3600, 9000, 18000, 36000],
      larvae: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      speed: [1, 5, 10, 15, 20, 25, 30, 35, 40, 45]
    },
    // Стоимость муравья и время вылупления личинки (сек) без ясель
    ANT: {
      worker:  { cost: { mushroom: 1 },            time: 60 },
      soldier: { cost: { nut: 20, mushroom: 10 },  time: 150 }
    },
    // Пока игра закрыта, распределённые рабочие продолжают добывать: предметов в секунду на одного рабочего
    AFK: { rate: 1 / 40, maxSec: 12 * 3600 },

    QUESTS: []   // заполняется ниже: по заданию на каждый уровень каждой комнаты
  };

  // Нормированный радиус края карты в зависимости от угла (периодическая гладкая функция)
  A.shapeR = function (t) {
    return 1 + 0.12 * Math.sin(2 * t + 0.7) + 0.09 * Math.sin(3 * t + 2.1) +
               0.06 * Math.sin(5 * t + 0.4) + 0.035 * Math.sin(7 * t + 1.3);
  };

  // ----- задания: на каждый уровень каждой комнаты; награды небольшие и разные -----
  (function () {
    const base = [5, 8, 12, 20, 30, 50, 80, 120, 180, 250];
    const kinds = { mushroom: ['mushroom'], leaf: ['mushroom', 'leaf'], nut: ['mushroom', 'leaf', 'nut'], nursery: ['nut', 'mushroom'], queen: ['nut', 'mushroom'] };
    const first = { queen: 2 };
    ['mushroom', 'leaf', 'nut', 'nursery', 'queen'].forEach(function (room) {
      const max = room === 'queen' ? 5 : 10;
      for (let lv = first[room] || 1; lv <= max; lv++) {
        const n = base[lv - 1], k = kinds[room], rw = {};
        // порядок и доли меняются от уровня к уровню, чтобы награды не повторялись
        const order = k.slice(); if (lv % 2 === 0) order.reverse();
        order.forEach(function (r, i) { rw[r] = Math.max(2, Math.round(n * (i === 0 ? 1 : (i === 1 ? 0.6 : 0.4)))); });
        A.C.QUESTS.push({ id: room + lv, room: room, level: lv, reward: rw });
      }
    });
  })();

  A.ICON = { leaf: '🍃', nut: '🌰', mushroom: '🍄' };
  C_CAP = A.C.CAP;

  // ----- формулы комнат -----
  A.STORES = ['leaf', 'mushroom', 'nut'];
  A.storeCap = function (type, lv) { return C_CAP[lv === undefined ? A.state.rooms[type] : lv] || 0; };
  // стоимость и время постройки уровня lv (1..10) камеры хранения
  A.storeCost = function (type, lv) {
    const d = A.C.STORE[type], out = {}, n = d.cost[lv - 1];
    if (n > 0) d.res.forEach(function (r) { out[r] = n; });
    return out;
  };
  A.storeTime = function (type, lv) { return A.C.STORE[type].time[lv - 1]; };
  A.soldierDmg = function (lv) { return A.C.SOLDIER.dmgBase + A.C.SOLDIER.dmgPerLv * (lv - 1); };
  A.soldierHp  = function (lv) { return A.C.SOLDIER.hpBase + A.C.SOLDIER.hpPerLv * (lv - 1); };

  // ----- камера королевы и ясли -----
  A.ROOMS = ['queen', 'nursery', 'leaf', 'mushroom', 'nut'];       // все комнаты, которые можно строить
  A.maxLv = function (room) { return room === 'queen' ? 5 : A.C.MAX_LEVEL; };
  A.workerCap = function (lv) { return A.C.QUEEN.workers[(lv || A.state.rooms.queen) - 1]; };
  A.soldierLevel = function (lv) { return A.C.QUEEN.soldierLv[(lv || A.state.rooms.queen) - 1]; };   // 0 — солдаты закрыты
  A.soldierCap = function (lv) { return A.soldierLevel(lv) ? A.C.SOLDIER.cap : 0; };   // всегда 50, улучшения комнат не меняют
  A.nurseryLarvae = function (lv) { lv = lv === undefined ? A.state.rooms.nursery : lv; return lv ? A.C.NURSERY.larvae[lv - 1] : 0; };
  A.nurserySpeed = function (lv) { lv = lv === undefined ? A.state.rooms.nursery : lv; return 1 + (lv ? A.C.NURSERY.speed[lv - 1] / 100 : 0); };

  // стоимость и время постройки уровня lv любой комнаты
  A.buildCost = function (room, lv) {
    if (room === 'queen') { const n = A.C.QUEEN.cost[lv - 1]; return n ? { nut: n } : {}; }
    if (room === 'nursery') return { nut: A.C.NURSERY.cost[lv - 1] };
    return A.storeCost(room, lv);
  };
  A.buildTime = function (room, lv) {
    if (room === 'queen') return A.C.QUEEN.time[lv - 1];
    if (room === 'nursery') return A.C.NURSERY.time[lv - 1];
    return A.storeTime(room, lv);
  };
})(window.AWE);
