window.AWE = window.AWE || {};
(function (A) {
  'use strict';

  A.VERSION = 'Alpha 0.2';

  A.C = {
    // Мир — неправильная «клякса»: радиус зависит от угла (см. shapeR), растянута по горизонтали
    CENTER: { x: 2500, y: 2000 },
    SHAPE:  { sx: 1850, sy: 1400 },
    NEST: { x: 2440, y: 2050, r: 52 },
    SAFE_R: 190,          // пауки не заходят в эту зону вокруг гнезда (она невидимая)
    DAY_LEN: 300,         // секунд в сутках
    MAX_LEVEL: 10,
    NODE_TARGET: 72,      // сколько ресурсов лежит на карте
    ITEM_SCALE: 2.1,      // размер ресурсов на карте

    PONDS: [
      { x: 1620, y: 1500, r: 150 },
      { x: 3350, y: 1440, r: 120 },
      { x: 3180, y: 2650, r: 170 },
      { x: 1500, y: 2480, r: 110 },
      { x: 2250, y: 1230, r: 130 }
    ],

    PLAYER:  { speed: 150, hp: 60, reach: 40, gatherTime: 1.4 },
    WORKER:  { speed: 105, hp: 12, gather: 2.5 },
    SOLDIER: { speed: 115, hpBase: 30, hpPerLv: 8, dmgBase: 6, dmgPerLv: 2, cd: 0.7, sight: 260 },
    SPIDER:  { hp: 80, speed: 62, chase: 100, aggro: 210, dmg: 10, cd: 0.85, count: 3, respawn: 45, leash: 700 },

    ANT: {
      worker:  { cost: { leaf: 15 },               time: 4 },
      soldier: { cost: { nut: 20, mushroom: 10 },  time: 8 }
    },

    QUESTS: [
      { id: 'q1', stat: 'leaf',     target: 20,  reward: { nut: 10 } },
      { id: 'q2', stat: 'nut',      target: 20,  reward: { leaf: 25 } },
      { id: 'q3', stat: 'mushroom', target: 10,  reward: { nut: 20, leaf: 20 } },
      { id: 'q4', stat: 'kills',    target: 1,   reward: { mushroom: 10 } },
      { id: 'q5', stat: 'ants',     target: 6,   reward: { leaf: 40, nut: 30 } },
      { id: 'q6', stat: 'leaf',     target: 100, reward: { nut: 60, mushroom: 15 } },
      { id: 'q7', stat: 'kills',    target: 5,   reward: { mushroom: 40 } },
      { id: 'q8', stat: 'ants',     target: 15,  reward: { leaf: 150, nut: 100, mushroom: 30 } }
    ]
  };

  // Нормированный радиус края карты в зависимости от угла (периодическая гладкая функция)
  A.shapeR = function (t) {
    return 1 + 0.12 * Math.sin(2 * t + 0.7) + 0.09 * Math.sin(3 * t + 2.1) +
               0.06 * Math.sin(5 * t + 0.4) + 0.035 * Math.sin(7 * t + 1.3);
  };

  A.ICON = { leaf: '🍃', nut: '🌰', mushroom: '🍄' };

  // ----- формулы комнат -----
  A.storageCap = function (lv) { return 60 * lv; };
  A.nurseryCap = function (lv) { return 5 + 3 * (lv - 1); };
  A.soldierDmg = function (lv) { return A.C.SOLDIER.dmgBase + A.C.SOLDIER.dmgPerLv * (lv - 1); };
  A.soldierHp  = function (lv) { return A.C.SOLDIER.hpBase + A.C.SOLDIER.hpPerLv * (lv - 1); };

  A.roomCost = function (room, lv) {
    if (room === 'storage')  return { leaf: 30 * lv, nut: 20 * lv };
    if (room === 'nursery')  return { nut: 25 * lv, mushroom: 6 * lv };
    return { leaf: 20 * lv, mushroom: 8 * lv }; // barracks
  };
})(window.AWE);
