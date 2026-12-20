window.AWE = window.AWE || {};
(function (A) {
  'use strict';

  A.VERSION = 'Alpha 0.3';

  A.C = {
    // Мир — остров неправильной формы посреди воды: радиус зависит от угла (см. shapeR)
    CENTER: { x: 3000, y: 2400 },
    SHAPE:  { sx: 2100, sy: 1600 },
    NEST: { x: 2940, y: 2450, r: 52 },
    SAFE_R: 190,          // пауки не заходят в эту зону вокруг гнезда (она невидимая)
    DAY_LEN: 300,         // секунд в сутках
    MAX_LEVEL: 10,
    ITEM_SCALE: 2.1,      // размер ресурсов на карте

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
    NODE_RING: { min: 380, max: 950 },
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
    HIT_R: { pine: 18, birch: 17, maple: 19, nut: 17, mushroom: 19 },

    PLAYER:  { speed: 135, hp: 60, gatherTime: 1.4, radius: 7 },
    WORKER:  { speed: 94.5, hp: 12, gather: 2.5 },
    SOLDIER: { speed: 115, hpBase: 30, hpPerLv: 8, dmgBase: 6, dmgPerLv: 2, cd: 0.7, sight: 260 },
    // Существо (паук): на карте не больше одного, новое появляется не чаще раза в 5 минут
    SPIDER:  { hp: 80, speed: 62, chase: 100, aggro: 210, dmg: 10, cd: 0.85, interval: 300, leash: 700, reward: 3 },

    ANT: {
      worker:  { cost: { mushroom: 1 },            time: 4 },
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
