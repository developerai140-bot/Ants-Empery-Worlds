(function (A) {
  'use strict';

  const C = A.C;

  A.night = 0;       // 0 — день, 1 — глубокая ночь
  A.started = false; // игра запущена (после экрана заставки)
  A.running = false;

  // Бонусы и штрафы к скорости не складываются: действует самый сильный из активных.
  // Приоритет: дождь (−5%) > ночь (+5%) > туман (+5%) > утро (без бонуса)
  A.speedMul = function () {
    const W = A.Weather;
    if (W && (W.cur === 'rain' || W.cur === 'storm') && W.kc > 0.5) return 0.95;
    if (A.night > 0.5) return 1.05;
    if (W && W.fogLevel() > 0.5) return 1.05;
    return 1;
  };
  A.speedBuff = function () {
    const W = A.Weather;
    if (W && (W.cur === 'rain' || W.cur === 'storm') && W.kc > 0.5) return 'rain';
    if (A.night > 0.5) return 'night';
    if (W && W.fogLevel() > 0.5) return 'fog';
    return 'day';
  };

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

  // ---- строительство комнат (время идёт по часам, поэтому продолжается и пока игра закрыта) ----
  A.startBuild = function (room) {
    const s = A.state, lv = s.rooms[room];
    if (s.build[room] || lv >= A.maxLv(room)) return false;
    const to = lv + 1, cost = A.buildCost(room, to);
    if (!A.canAfford(cost)) { A.UI.toast(A.t('toast_nores')); return false; }
    A.pay(cost);
    const sec = A.buildTime(room, to);
    s.build[room] = { to: to, end: Date.now() + sec * 1000, total: sec };
    A.Audio.click();
    A.Save.mark();
    return true;
  };

  A.updateBuilds = function () {
    const s = A.state, now = Date.now();
    A.ROOMS.forEach(function (t) {
      const b = s.build[t];
      if (!b || now < b.end) return;
      s.rooms[t] = b.to;
      s.build[t] = null;
      if (t === 'queen') {                        // новые уровни солдат: подтягиваем уже живых
        const hp = A.soldierHp(A.soldierLevel());
        for (const a of A.Ent.ants) if (a.kind === 'soldier') { a.hp += hp - a.maxhp; a.maxhp = hp; }
      }
      A.Audio.up();
      A.Save.mark();
      A.UI.toast(A.t('toast_built', A.t('room_' + t), b.to));
      if (!s.flags.h4 && A.STORES.indexOf(t) >= 0) { s.flags.h4 = true; A.UI.hint(A.t('hint4'), 12000); }
    });
  };

  A.fmtClock = function (sec) {                // ч:мм:сс
    sec = Math.max(0, Math.floor(sec));
    return Math.floor(sec / 3600) + ':' + String(Math.floor(sec % 3600 / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  };

  A.fmtTime = function (sec) {
    sec = Math.max(0, Math.ceil(sec));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60, out = [];
    if (h) out.push(h + ' ' + A.t('u_h'));
    if (m) out.push(m + ' ' + A.t('u_m'));
    if (x && !h) out.push(x + ' ' + A.t('u_s'));
    return out.join(' ') || ('0 ' + A.t('u_s'));
  };

  // ---- муравьи и личинки ----
  A.count = function (kind) {
    let n = 0;
    for (const a of A.Ent.ants) if (a.kind === kind) n++;
    return n;
  };
  A.larvaCount = function (kind) {
    let n = 0;
    for (const l of A.state.larvae) if (!kind || l.kind === kind) n++;
    return n;
  };
  A.antCount = function () { return A.Ent.ants.length; };                // живые муравьи
  A.antTotal = function () { return A.Ent.ants.length + A.state.larvae.length; };

  function newLarva(kind) {
    const s = A.state, p = A.Inside.queenPoint();
    s.larvae.push({ id: s.larvaId++, kind: kind, t: C.ANT[kind].time, total: C.ANT[kind].time, loc: 'floor', x: p.x, y: p.y, held: false });
    A.Save.mark();
  }

  // Солдат заказывается в меню «Армия»: деньги списываются, у королевы появляется личинка
  A.orderAnt = function (kind) {
    const s = A.state, def = C.ANT[kind];
    if (kind !== 'soldier') return false;                 // рабочих теперь создаёт королева, когда ей приносят еду
    if (!A.soldierLevel()) { A.UI.toast(A.t('toast_soldier_locked')); return false; }
    if (A.count(kind) + A.larvaCount(kind) >= A.soldierCap()) { A.UI.toast(A.t('toast_soldiers_full')); return false; }
    if (!A.canAfford(def.cost)) { A.UI.toast(A.t('toast_nores')); return false; }
    A.pay(def.cost);
    newLarva(kind);
    A.Audio.click();
    A.UI.toast(A.t('toast_larva'));
    if (!s.flags.h6) { s.flags.h6 = true; A.UI.hint(A.t('hint6'), 12000); }
    return true;
  };

  // Принесли еду королеве: она откладывает личинку рабочего. Возвращает true, если еда принята
  A.feedQueen = function () {
    if (A.count('worker') + A.larvaCount('worker') >= A.workerCap()) { A.UI.toast(A.t('toast_workers_full')); return false; }
    newLarva('worker');
    A.Audio.deliver();
    A.UI.toast(A.t('toast_larva'));
    if (!A.state.flags.h6) { A.state.flags.h6 = true; A.UI.hint(A.t('hint6'), 12000); }
    return true;
  };

  // Скорость вылупления: в яслях быстрее, чем на полу у королевы
  A.larvaRate = function (l) { return (l.loc === 'nursery' && A.Inside.inNursery(l)) ? A.nurserySpeed() : 1; };   // бонус только внутри комнаты ясель

  // Личинка вылупилась: муравей появляется в комнате королевы
  A.hatch = function (l, silent) {
    const i = A.state.larvae.indexOf(l);
    if (i >= 0) A.state.larvae.splice(i, 1);
    if (A.Ent.player.carry === 'larva' && A.Ent.player.carrySub === l.id) { A.Ent.player.carry = null; A.Ent.player.carrySub = null; }
    const ant = A.Ent.spawnAnt(l.kind, 'queen');
    if (!silent) {
      A.Audio.spawn();
      A.fx(ant.ix, ant.iy - 20, '🐜', '#fff', true);
      A.UI.toast(A.t(l.kind === 'worker' ? 'toast_born_worker' : 'toast_born_soldier'));
    }
    A.Save.mark();
  };

  A.updateLarvae = function (dt) {
    const arr = A.state.larvae.slice();
    for (const l of arr) {
      l.t -= dt * A.larvaRate(l);
      if (l.t <= 0) A.hatch(l);
    }
  };

  // Выбросить то, что несёшь (личинку — на пол, ресурс — насовсем)
  A.dropCarry = function () {
    const P = A.Ent.player;
    if (!P.carry) return;
    if (P.carry === 'larva') A.Inside.dropLarva();
    else {
      const inn = A.inside, p = inn ? A.Ent.inner : P;
      A.fx(p.x, p.y - 14, '🗑️', '#fff', inn);
      P.carry = null; P.carrySub = null;
    }
    A.Audio.click();
    A.Save.mark();
  };

  // ---- добыча, пока игра закрыта или свёрнута ----
  // Результат зависит от числа рабочих и от того, сколько из них отправлено на конкретный ресурс
  A.afk = function (sec) {
    const s = A.state, W = A.World, E = A.Ent;
    sec = Math.min(sec, C.AFK.maxSec);
    if (!(sec >= 5)) return null;
    const rep = { sec: sec, got: { leaf: 0, mushroom: 0, nut: 0 }, born: 0 };

    const workersBefore = A.count('worker');       // отправлять на добычу можно только тех, кто уже есть

    // личинки вылупляются
    for (const l of s.larvae.slice()) {
      l.t -= sec * A.larvaRate(l);
      if (l.t <= 0) { A.hatch(l, true); rep.born++; }
    }

    // добыча: только распределённые рабочие, которые уже были до этого
    let free = workersBefore;
    ['leaf', 'mushroom', 'nut'].forEach(function (t) {
      const w = Math.min(s.alloc[t], free);
      free -= w;
      if (w <= 0) return;
      let n = Math.floor(w * sec * C.AFK.rate);
      n = Math.min(n, Math.max(0, A.storeCap(t) - s.res[t]));
      let left = 0;
      for (const nd of W.nodes) if (nd.type === t && nd.marked && !(nd.cap && A.Red.alive())) left += nd.amount;
      n = Math.min(n, left);
      if (n <= 0) return;
      let need = n;
      for (const nd of W.nodes.slice()) {
        if (nd.type !== t || !nd.marked || need <= 0 || (nd.cap && A.Red.alive())) continue;
        const take = Math.min(nd.amount, need);
        nd.amount -= take; need -= take;
        if (nd.amount <= 0) W.removeNode(nd);
      }
      s.res[t] += n; s.stats[t] += n; rep.got[t] += n;
    });
    W.fill();
    A.Save.mark();
    return rep;
  };

  A.questProgress = function (q) { return A.state.rooms[q.room] || 0; };

  A.claimQuest = function (id) {
    const q = C.QUESTS.find(function (x) { return x.id === id; });
    if (!q || A.state.claimed[id] || A.questProgress(q) < q.level) return false;
    let any = false;
    for (const k in q.reward) if (A.storeCap(k)) any = true;
    if (!any) { A.UI.toast(A.t('toast_nostore', A.t('res_' + Object.keys(q.reward)[0]))); return false; }
    A.state.claimed[id] = true;
    for (const k in q.reward) A.addRes(k, q.reward[k]);          // то, для чего нет камеры, просто пропускается
    A.Audio.win();
    A.Save.mark();
    A.UI.toast(A.t('toast_claim'));
    return true;
  };

  // ---- созыв солдат: группа до 10 человек; повторное нажатие подтягивает новых на место погибших ----
  A.rallyGroup = [];
  A.refillRally = function () {
    const E = A.Ent, P = E.player;
    A.rallyGroup = A.rallyGroup.filter(function (a) { return E.ants.indexOf(a) >= 0 && a.loc !== 'in'; });
    const free = E.ants.filter(function (a) { return a.kind === 'soldier' && a.loc !== 'in' && A.rallyGroup.indexOf(a) < 0; });
    free.sort(function (a, b) { return Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y); });
    while (A.rallyGroup.length < C.SOLDIER.rally && free.length) A.rallyGroup.push(free.shift());
    return A.rallyGroup.length;
  };

  let lastRallyTap = 0;
  A.toggleRally = function () {
    const now = Date.now(), dbl = now - lastRallyTap < 450;
    lastRallyTap = now;
    if (dbl) {                                          // двойное нажатие: погибших заменяют другие солдаты
      A.state.rally = true;
      const n = A.refillRally();
      A.UI.syncRally(); A.Save.mark(); A.Audio.click();
      A.UI.toast(A.t('rally_refill', n, C.SOLDIER.rally));
      return;
    }
    A.state.rally = !A.state.rally;
    if (A.state.rally) A.refillRally(); else A.rallyGroup = [];
    A.UI.syncRally();
    A.Save.mark();
    A.Audio.click();
    A.UI.toast(A.t(A.state.rally ? 'rally_on' : 'rally_off'));
  };

  // ---- пометка источников: рабочие ходят только к помеченным ----
  A.toggleMark = function (n) {
    n.marked = !n.marked;
    A.Save.mark(); A.Audio.click();
    A.fx(n.x, n.y - n.hr - 22, n.marked ? '🚩' : '✖', '#fff');
  };

  // ---- склад: взять еду и отнести королеве ----
  A.takeFromStore = function (type) {
    const P = A.Ent.player;
    if (P.carry || A.state.res[type] <= 0) return false;
    A.state.res[type]--;
    P.carry = type; P.carrySub = type === 'leaf' ? 'pine' : null;
    if (A.inside) A.Ent.inner.hold = type;
    A.Audio.pickup(); A.Save.mark();
    return true;
  };
})(window.AWE);
