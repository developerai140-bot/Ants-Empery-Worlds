window.AWE = window.AWE || {};
(function (A) {
  'use strict';

  A.VERSION = 'Alpha 0.1';

  A.C = {
    WORLD: 2600,
    NEST: { x: 1300, y: 1300, r: 52 },
    SAFE_R: 190,          // пауки не заходят в эту зону вокруг гнезда
    DAY_LEN: 300,         // секунд в сутках
    MAX_LEVEL: 10,
    NODE_TARGET: 64,      // сколько ресурсов лежит на карте

    PONDS: [
      { x: 560,  y: 700,  r: 150 },
      { x: 2050, y: 520,  r: 120 },
      { x: 1850, y: 2000, r: 170 },
      { x: 620,  y: 1950, r: 110 }
    ],

    PLAYER:  { speed: 150, hp: 60, bite: 10, biteCd: 0.45, reach: 46, gatherTime: 0.9 },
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
