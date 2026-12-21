(function (A) {
  'use strict';

  const C = A.C;

  A.night = 0;       // 0 — день, 1 — глубокая ночь
  A.started = false; // игра запущена (после экрана заставки)
  A.running = false;

  A.speedMul = function () { return A.night > 0.5 ? 1.05 : 1; }; // ночью муравьи на 5% быстрее

  A.updateDayNight = function () {
    const t = (A.state.time % C.DAY_LEN) / C.DAY_LEN;
    const light = 0.5 + 0.5 * Math.cos(t * Math.PI * 2);
    let x = (0.55 - light) / 0.4;
    x = Math.max(0, Math.min(1, x));
    A.night = x * x * (3 - 2 * x);
  };

  A.canAfford = function (cost) {
    for (const k in cost) if (A.state.res[k] < cost[k]) return false;
    return true;
  };

  A.pay = function (cost) {
    for (const k in cost) A.state.res[k] -= cost[k];
  };

  // Добавляет ресурс с учётом вместимости его камеры хранения. Возвращает сколько реально добавлено
  A.addRes = function (type, n) {
    const cap = A.storeCap(type);
    const add = Math.max(0, Math.min(n, cap - A.state.res[type]));
    A.state.res[type] += add;
    return add;
  };

  // Есть ли у ресурса построенная камера, где ещё есть место
  A.storeFree = function (type) {
    const cap = A.storeCap(type);
    return cap > 0 && A.state.res[type] < cap;
  };

  // Доставка одного ресурса в камеру хранения (inn — игрок внутри муравейника)
  A.deliver = function (type, who, x, y, inn) {
    const add = A.addRes(type, 1);
    if (!add) {
      A.fx(x, y - 10, '✕', '#ff8a70', inn);
      if (who === 'player') A.UI.toast(A.storeCap(type) ? A.t('toast_storage') : A.t('toast_nostore', A.t('res_' + type)));
      return false;
    }
    A.state.stats[type]++;
    A.Save.mark();
    A.fx(x, y - 10, '+1 ' + A.ICON[type], '#fff3b0', inn);
    if (who === 'player') A.Audio.deliver();
    if (!A.state.flags.h2) { A.state.flags.h2 = true; A.UI.hint(A.t('hint2'), 10000); }
    return true;
  };

  // ---- строительство камер хранения (время идёт по часам, поэтому продолжается и пока игра закрыта) ----
  A.startBuild = function (type) {
    const s = A.state, lv = s.rooms[type];
    if (s.build[type] || lv >= C.MAX_LEVEL) return false;
    const to = lv + 1, cost = A.storeCost(type, to);
    if (!A.canAfford(cost)) { A.UI.toast(A.t('toast_nores')); return false; }
    A.pay(cost);
    const sec = A.storeTime(type, to);
    s.build[type] = { to: to, end: Date.now() + sec * 1000, total: sec };
    A.Audio.click();
    A.Save.mark();
    return true;
  };

  A.updateBuilds = function () {
    const s = A.state, now = Date.now();
    A.STORES.forEach(function (t) {
      const b = s.build[t];
      if (!b || now < b.end) return;
      s.rooms[t] = b.to;
      s.build[t] = null;
      A.Audio.up();
      A.Save.mark();
      A.UI.toast(A.t('toast_built', A.t('room_' + t), b.to));
      if (!s.flags.h4) { s.flags.h4 = true; A.UI.hint(A.t('hint4'), 12000); }
    });
  };

  A.fmtTime = function (sec) {
    sec = Math.max(0, Math.ceil(sec));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60, out = [];
    if (h) out.push(h + ' ' + A.t('u_h'));
    if (m) out.push(m + ' ' + A.t('u_m'));
    if (x && !h) out.push(x + ' ' + A.t('u_s'));
    return out.join(' ') || ('0 ' + A.t('u_s'));
  };

  // Прокачка детской и казармы — мгновенная, за ресурсы
  A.upgradeRoom = function (room) {
    const s = A.state, lv = s.rooms[room];
    if (lv >= C.MAX_LEVEL) return false;
    const cost = A.roomCost(room, lv);
    if (!A.canAfford(cost)) { A.UI.toast(A.t('toast_nores')); return false; }
    A.pay(cost);
    s.rooms[room] = lv + 1;
    if (room === 'barracks') {
      const hp = A.soldierHp(lv + 1), diff = hp - A.soldierHp(lv);
      for (const a of A.Ent.ants) if (a.kind === 'soldier') { a.maxhp = hp; a.hp += diff; }
    }
    A.Audio.up();
    A.Save.mark();
    A.UI.toast(A.t('toast_up', A.t('room_' + room)));
    return true;
  };

  A.antCount = function () { return A.Ent.ants.length + A.state.queue.length; };

  A.orderAnt = function (kind) {
    const s = A.state, def = C.ANT[kind];
    if (A.antCount() >= A.nurseryCap(s.rooms.nursery)) { A.UI.toast(A.t('toast_nursery_full')); return false; }
    if (!A.canAfford(def.cost)) { A.UI.toast(A.t('toast_nores')); return false; }
    A.pay(def.cost);
    s.queue.push({ kind: kind, t: def.time, total: def.time });
    A.Audio.click();
    A.Save.mark();
    return true;
  };

  A.questProgress = function (q) {
    if (q.stat === 'ants') return A.Ent.ants.length;
    return A.state.stats[q.stat] || 0;
  };

  A.claimQuest = function (id) {
    const q = C.QUESTS.find(function (x) { return x.id === id; });
    if (!q || A.state.claimed[id] || A.questProgress(q) < q.target) return false;
    for (const k in q.reward) if (!A.storeCap(k)) { A.UI.toast(A.t('toast_nostore', A.t('res_' + k))); return false; }
    A.state.claimed[id] = true;
    for (const k in q.reward) A.addRes(k, q.reward[k]);
    A.Audio.win();
    A.Save.mark();
    A.UI.toast(A.t('toast_claim'));
    return true;
  };

  A.toggleRally = function () {
    A.state.rally = !A.state.rally;
    A.UI.syncRally();
    A.Save.mark();
    A.Audio.click();
    A.UI.toast(A.t(A.state.rally ? 'rally_on' : 'rally_off'));
  };
})(window.AWE);
