(function (A) {
  'use strict';

  const C = A.C;
  const $ = function (id) { return document.getElementById(id); };

  const UI = A.UI = { current: null, resetArmed: false };

  let sheet, body, title, backdrop, toasts, hintEl;
  const hudCache = {};

  // Что показывает бестиарий. Растения: Листья, Грибы, Орехи. Существа: группы (пока заполнены не все)
  const BEST = {
    leaves: [
      { id: 'pine', kind: 'leaf:pine', leaf: 'pine' },
      { id: 'birch', kind: 'leaf:birch', leaf: 'birch' },
      { id: 'maple', kind: 'leaf:maple', leaf: 'maple' }
    ],
    mushrooms: [
      { id: 'boletus', kind: 'mushroom:boletus', mush: 'boletus' },
      { id: 'leccinum', kind: 'mushroom:leccinum', mush: 'leccinum' },
      { id: 'amanita', kind: 'mushroom:amanita', mush: 'amanita' }
    ],
    nuts: [{ id: 'nut', kind: 'nut', amount: 'nut' }],
    arachnids: [{ id: 'dwarf', kind: 'dwarf', creature: 'dwarf' }],
    centipedes: [{ id: 'centipede', kind: 'centipede', creature: 'centipede' }],
    crustaceans: [],
    worms: [{ id: 'worm', kind: 'worm', creature: 'worm' }],
    molluscs: [],
    flyers: [],
    insects: []
  };
  const SUBS = { plants: ['leaves', 'mushrooms', 'nuts'], creatures: ['arachnids', 'centipedes', 'crustaceans', 'worms', 'molluscs', 'flyers', 'insects'] };
  function curSub() { const tab = UI.bestTab || 'plants'; UI.subs = UI.subs || { plants: 'leaves', creatures: 'arachnids' }; return UI.subs[tab]; }
  function bestList() { return BEST[curSub()]; }

  function setText(id, v) {
    if (hudCache[id] === v) return;
    hudCache[id] = v;
    $(id).textContent = v;
  }

  function costHTML(cost) {
    if (!Object.keys(cost).length) return '<span class="chip ok">' + A.t('free') + '</span>';
    return Object.keys(cost).map(function (k) {
      const ok = A.state.res[k] >= cost[k];
      return '<span class="chip ' + (ok ? 'ok' : 'no') + '">' + A.ICON[k] + cost[k] + '</span>';
    }).join('');
  }

  // Что даёт уровень lv комнаты t (текст)
  function gives(t, lv) {
    if (A.STORES.indexOf(t) >= 0) return A.t('g_store', A.storeCap(t, lv));
    if (t === 'queen') { const sl = A.soldierLevel(lv); return A.t(sl ? 'g_queen_s' : 'g_queen', A.workerCap(lv), sl); }
    return A.t('g_nursery', A.nurseryLarvae(lv), Math.round((A.nurserySpeed(lv) - 1) * 100));
  }

  function rewardHTML(r) {
    return Object.keys(r).map(function (k) { return '<span class="chip gain">+' + r[k] + A.ICON[k] + '</span>'; }).join('');
  }

  // ---------- построение панелей (один раз при открытии) ----------
  const builders = {
    colony: function () {
      return A.ROOMS.map(function (t) {
        return '<div class="card">' +
          '<div class="card-h"><b>' + A.t('room_' + t) + '</b><span class="lv" id="rm-lv-' + t + '"></span></div>' +
          '<p id="rm-eff-' + t + '"></p><div class="bar" id="rm-bbw-' + t + '"><i id="rm-bb-' + t + '"></i></div>' +
          '<div class="row"><span class="costs" id="rm-cost-' + t + '"></span>' +
          '<button class="btn" id="rm-btn-' + t + '" data-act="build" data-arg="' + t + '"></button></div></div>';
      }).join('');
    },
    army: function () {
      let h = '<div class="card" id="cr-card"></div><p class="cap">' + A.t('army_info') + '</p>';
      ['soldier'].forEach(function (k) {              // рабочих здесь больше нет: их создаёт королева, когда ей приносят еду
        h += '<div class="card"><div class="prev"><canvas class="ant-prev" data-kind="' + k + '" width="240" height="144"></canvas>' +
          '<div><div class="card-h"><b>' + A.t(k + 's') + '</b><span class="lv" id="n-' + k + '"></span></div><p>' + A.t(k + 's_d') + '</p></div></div>' +
          '<p class="note" id="note-' + k + '"></p>' +
          '<div class="row"><span class="costs" id="acost-' + k + '"></span>' +
          '<button class="btn" id="abtn-' + k + '" data-act="order" data-arg="' + k + '">' + A.t('make_' + k) + '</button></div>' +
          '</div>';
      });
      return h + '<button class="btn wide" data-act="openbest">📖 ' + A.t('bestiary') + '</button>';
    },
    alloc: function () {
      let h = '<div class="card"><div class="card-h"><b>' + A.t('al_title') + '</b><span class="lv" id="al-free"></span></div><p>' + A.t('al_info') + '</p>';
      ['leaf', 'mushroom', 'nut'].forEach(function (t) {
        h += '<div class="row alrow"><div class="al-name">' + A.ICON[t] + ' ' + A.t('al_' + t) + '<small id="aln-' + t + '"></small></div>' +
          '<div class="stepper"><button class="btn sm" id="alm-' + t + '" data-act="alloc" data-arg="' + t + ':-1">−</button>' +
          '<input class="numin" id="al-' + t + '" data-t="' + t + '" type="number" inputmode="numeric" min="0" value="0" aria-label="' + A.t('al_' + t) + '">' +
          '<button class="btn sm" id="alp-' + t + '" data-act="alloc" data-arg="' + t + ':1">+</button></div></div>';
      });
      return h + '</div><p class="cap">' + A.t('al_afk') + '</p>';
    },
    ants: function () { return '<div class="card" id="ants-card"></div><p class="cap">' + A.t('ants_info') + '</p>'; },
    changelog: function () {                          // кнопки с версиями: открывается только выбранная
      const list = A.CHANGELOG[A.lang] || A.CHANGELOG.ru;
      const sel = Math.max(0, Math.min(UI.logSel || 0, list.length - 1)), e = list[sel];
      return '<div class="chips">' + list.map(function (x, i) {
        return '<button class="chip-btn' + (i === sel ? ' active' : '') + '" data-act="logsel" data-arg="' + i + '">' + x.v.replace('Alpha ', '') + '</button>';
      }).join('') + '</div>' +
        '<div class="card"><div class="card-h"><b>' + e.v + '</b><span class="lv">' + (e.date || '') + '</span></div><ul class="log">' +
        e.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul></div>';
    },
    bestiary: function () {
      const tab = UI.bestTab || 'plants', list = bestList();
      const sel = UI.bestSel && list.find(function (x) { return x.id === UI.bestSel; });
      if (sel) {                                    // подробная карточка
        let stat = '', extra = '';
        if (sel.leaf) {
          const l = C.LEAVES.find(function (x) { return x.id === sel.leaf; });
          stat = A.t('b_stats_leaf', Math.round(l.chance * 100), l.min, l.max);
        } else if (sel.mush) {
          const m = C.MUSHROOMS.find(function (x) { return x.id === sel.mush; });
          stat = A.t('b_stats_leaf', Math.round(m.chance * 100), m.min, m.max);
        } else if (sel.amount) stat = A.t('b_stats_one', C.AMOUNT[sel.amount][0], C.AMOUNT[sel.amount][1]);
        else if (sel.creature) extra = A.t('b_' + sel.id + '_stats').split('|').map(function (x) { return '<span class="chip">' + x + '</span>'; }).join('');
        return '<button class="btn ghost back" data-act="bback">← ' + A.t('back') + '</button>' +
          '<div class="card"><canvas class="ant-prev big" data-kind="' + sel.kind + '" data-mul="2" width="480" height="288"></canvas>' +
          '<div class="card-h" style="margin-top:10px"><b>' + A.t('b_' + sel.id + '_name') + '</b></div>' +
          (stat ? '<div class="costs" style="margin-top:6px"><span class="chip gain">' + stat + '</span></div>' : '') +
          (extra ? '<div class="costs" style="margin-top:6px">' + extra + '</div>' : '') +
          '<p>' + A.t('b_' + sel.id + '_d') + '</p></div>';
      }
      let h = '<div class="seg tabs">' +
        '<button class="btn' + (tab === 'plants' ? ' active' : '') + '" data-act="btab" data-arg="plants">' + A.t('plants') + '</button>' +
        '<button class="btn' + (tab === 'creatures' ? ' active' : '') + '" data-act="btab" data-arg="creatures">' + A.t('creatures') + '</button></div>';
      const cs = curSub();
      h += '<div class="chips subtabs">' + SUBS[tab].map(function (k) {
        return '<button class="chip-btn' + (cs === k ? ' active' : '') + '" data-act="bsub" data-arg="' + k + '">' + A.t('sub_' + k) + '</button>';
      }).join('') + '</div>';
      if (!list.length) return h + '<div class="empty">' + A.t('b_empty') + '</div>';
      h += '<div class="grid">';
      list.forEach(function (e) {                   // только картинка и название: подробности по нажатию
        h += '<button class="tile" data-act="bopen" data-arg="' + e.id + '" aria-label="' + A.t('b_' + e.id + '_name') + '">' +
          '<canvas data-kind="' + e.kind + '" width="240" height="144"></canvas><span>' + A.t('b_' + e.id + '_name') + '</span></button>';
      });
      return h + '</div>';
    },
    quests: function () {
      const room = UI.qRoom || 'mushroom';
      const ready = function (r) { return C.QUESTS.some(function (q) { return q.room === r && !A.state.claimed[q.id] && A.questProgress(q) >= q.level; }); };
      let h = '<div class="chips">' + ['mushroom', 'leaf', 'nut', 'nursery', 'queen'].map(function (r) {
        return '<button class="chip-btn' + (r === room ? ' active' : '') + '" data-act="qroom" data-arg="' + r + '">' + A.t('qr_' + r) + (ready(r) ? ' ●' : '') + '</button>';
      }).join('') + '</div>';
      return h + C.QUESTS.filter(function (q) { return q.room === room; }).map(function (q) {
        return '<div class="card" id="q-' + q.id + '">' +
          '<div class="card-h"><b>' + A.t('q_room', A.t('room_' + q.room), q.level) + '</b><span class="lv" id="qp-' + q.id + '"></span></div>' +
          '<div class="bar"><i id="qb-' + q.id + '"></i></div>' +
          '<div class="row"><span class="costs">' + rewardHTML(q.reward) + '</span>' +
          '<button class="btn" id="qbtn-' + q.id + '" data-act="claim" data-arg="' + q.id + '">' + A.t('claim') + '</button></div>' +
          '</div>';
      }).join('');
    },
    settings: function () {
      return '<div class="card"><div class="row"><b>' + A.t('changelog') + '</b><button class="btn" data-act="openlog">' + A.t('open') + '<span class="newdot" id="log-new"></span></button></div></div>' +
        '<div class="card"><div class="card-h"><b>' + A.t('lang') + '</b></div>' +
        '<div class="seg"><button class="btn" id="lang-ru" data-act="lang" data-arg="ru">Русский</button>' +
        '<button class="btn" id="lang-en" data-act="lang" data-arg="en">English</button></div></div>' +
        '<div class="card"><div class="row"><b>' + A.t('sound') + '</b><button class="btn tg" id="tg-sound" data-act="sound"></button></div></div>' +
        '<div class="card"><div class="row"><b>' + A.t('music') + '</b><button class="btn tg" id="tg-music" data-act="music"></button></div></div>' +
        '<div class="card"><div class="row"><b>' + A.t('fullscreen') + '</b><button class="btn tg" id="tg-full" data-act="fullscreen"></button></div></div>' +
        '<div class="card"><div class="row"><b>' + A.t('zoom_set') + '</b><button class="btn tg" id="tg-zoom" data-act="zoomtoggle"></button></div></div>' +
        '<div class="card"><div class="card-h"><b>' + A.t('save_title') + '</b></div>' +
        '<p>' + A.t('save_info') + ' <span id="save-last"></span></p>' +
        '<button class="btn wide" data-act="savenow">' + A.t('save_now') + '</button></div>' +
        '<div class="card"><button class="btn danger wide" id="btn-reset" data-act="reset">' + A.t('reset') + '</button></div>' +
        '<p class="cap">' + A.t('version', A.VERSION) + '</p>';
    }
  };

  // ---------- обновление значений (без пересборки кнопок) ----------
  function setDisabled(id, v) { const e = $(id); if (e && e.disabled !== v) e.disabled = v; }
  function setHTML(id, h) { const e = $(id); if (e && e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } }
  function setTxt(id, h) { const e = $(id); if (e && e.textContent !== h) e.textContent = h; }

  const refreshers = {
    colony: function () {
      const s = A.state;
      A.ROOMS.forEach(function (t) {
        const lv = s.rooms[t], b = s.build[t], max = lv >= A.maxLv(t), store = A.STORES.indexOf(t) >= 0;
        setTxt('rm-lv-' + t, lv ? A.t('level', lv) : A.t('st_none'));
        let html = '';
        if (lv) html += (store ? A.t('st_stored', s.res[t], A.storeCap(t)) : A.t('st_now', gives(t, lv))) + '<br>';
        let pct = 0;
        if (b) {
          const left = (b.end - Date.now()) / 1000;
          pct = Math.max(0, Math.min(100, (1 - left / b.total) * 100));
          html += A.t('st_building', b.to, A.fmtTime(left));
        } else if (max) html += A.t('maxlvl');
        else if (lv) html += A.t('st_next', lv + 1, gives(t, lv + 1), A.fmtTime(A.buildTime(t, lv + 1)));
        else html += A.t('st_next0', gives(t, 1), A.fmtTime(A.buildTime(t, 1)));
        setHTML('rm-eff-' + t, html);
        $('rm-bbw-' + t).style.display = b ? '' : 'none';
        $('rm-bb-' + t).style.width = pct.toFixed(1) + '%';
        const next = max ? null : A.buildCost(t, lv + 1);
        setHTML('rm-cost-' + t, b || max ? '' : costHTML(next));
        setTxt('rm-btn-' + t, b ? A.t('building') : max ? A.t('maxlvl') : A.t(lv ? 'upgrade' : 'build'));
        setDisabled('rm-btn-' + t, !!b || max || !A.canAfford(next || {}));
      });
    },
    army: function () {
      const cr = A.Ent.spiders[0];                       // существо на карте или время до следующего
      if (cr) setHTML('cr-card', '<div class="cr-line"><span class="big">' + ({ arachnid: '🕷️', centipede: '🐛', worm: '🪱' }[C.CREATURES[cr.type].group] || '🕷️') + '</span><div><b>' + A.t('cr_title') + '</b><br>' + A.t('cr_alive', A.t('b_' + cr.type + '_name')) + '</div></div>');
      else setHTML('cr-card', '<div class="cr-line"><span class="big">⏳</span><div><b>' + A.t('cr_title') + '</b><br>' + A.t('cr_next', A.fmtClock(Math.max(0, (A.state.creatureEnd - Date.now()) / 1000))) + '</div></div>');
      ['soldier'].forEach(function (k) {
        const cap = A.soldierCap(), have = A.count(k), lar = A.larvaCount(k);
        const locked = !A.soldierLevel();
        setTxt('n-' + k, locked ? '🔒' : have + (lar ? ' (+' + lar + ')' : '') + ' / ' + cap);
        setTxt('note-' + k, locked ? A.t('soldier_locked') : (have + lar >= cap ? A.t('army_full') : ''));
        setHTML('acost-' + k, costHTML(C.ANT[k].cost));
        setDisabled('abtn-' + k, locked || have + lar >= cap || !A.canAfford(C.ANT[k].cost));
      });
    },
    alloc: function () {
      const al = A.state.alloc, w = A.count('worker');
      const sum = al.leaf + al.mushroom + al.nut, free = Math.max(0, w - sum);
      setTxt('al-free', A.t('al_free', free));
      ['leaf', 'mushroom', 'nut'].forEach(function (t) {
        const inp = $('al-' + t);
        if (inp && document.activeElement !== inp && inp.value !== String(al[t])) inp.value = al[t];
        setDisabled('alm-' + t, al[t] <= 0);
        setDisabled('alp-' + t, free <= 0);
        const hasMark = A.World.nodes.some(function (n) { return n.type === t && n.marked && !(n.cap && A.Red.alive()); });
        setTxt('aln-' + t, !A.storeCap(t) ? A.t('al_nostore') : (!A.storeFree(t) ? A.t('al_full') : (!hasMark ? A.t('al_nomark') : '')));
      });
    },
    ants: function () {
      const s = A.state, w = A.count('worker'), so = A.count('soldier');
      const al = s.alloc, assigned = Math.min(w, al.leaf + al.mushroom + al.nut);
      let waiting = 0;
      A.Ent.ants.forEach(function (a) { if (a.kind === 'worker' && a.loc === 'in' && a.home === 'q') waiting++; });
      const nl = s.larvae.filter(function (l) { return l.loc === 'nursery'; }).length;
      function row(label, val, sub) { return '<div class="stat-row"><span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><b>' + val + '</b></div>'; }
      setHTML('ants-card',
        row(A.t('ants_total'), w + so) +
        row(A.t('workers'), w + ' / ' + A.workerCap(), A.t('ants_assigned', assigned, waiting)) +
        row(A.t('soldiers'), A.soldierLevel() ? so + ' / ' + A.soldierCap() : '🔒', A.soldierLevel() ? A.t('ants_slevel', A.soldierLevel()) : A.t('soldier_locked')) +
        row(A.t('ants_larvae'), s.larvae.length, A.t('ants_nursery', nl, A.nurseryLarvae())));
    },
    changelog: function () { /* статичная страница */ },
    quests: function () {
      C.QUESTS.forEach(function (q) {
        const pr = Math.min(q.level, A.questProgress(q));
        const done = !!A.state.claimed[q.id];
        setTxt('qp-' + q.id, pr + ' / ' + q.level);
        const b = $('qb-' + q.id);
        if (b) b.style.width = Math.round(pr / q.level * 100) + '%';
        const btn = $('qbtn-' + q.id);
        if (btn) {
          const txt = done ? A.t('claimed') : A.t('claim');
          if (btn.textContent !== txt) btn.textContent = txt;
          setDisabled('qbtn-' + q.id, done || pr < q.level);
        }
      });
    },
    bestiary: function () { /* статичная страница */ },
    settings: function () {
      const st = A.state.settings;
      $('lang-ru').classList.toggle('active', A.lang === 'ru');
      $('lang-en').classList.toggle('active', A.lang === 'en');
      setTxt('tg-sound', A.t(st.sound ? 'on' : 'off'));
      setTxt('tg-music', A.t(st.music ? 'on' : 'off'));
      setTxt('tg-full', A.t(st.fullscreen ? 'on' : 'off'));
      setTxt('tg-zoom', A.t(st.zoomOn !== false ? 'on' : 'off'));
      const tz = $('tg-zoom'); if (tz) tz.classList.toggle('active', st.zoomOn !== false);
      const t = A.state.savedAt ? new Date(A.state.savedAt).toLocaleTimeString() : '—';
      setTxt('save-last', A.t('save_last', t));
      $('tg-full').classList.toggle('active', !!st.fullscreen);
      $('tg-sound').classList.toggle('active', st.sound);
      $('tg-music').classList.toggle('active', st.music);
      setTxt('btn-reset', A.t(UI.resetArmed ? 'reset_confirm' : 'reset'));
      const ln = $('log-new'); if (ln) ln.style.display = A.state.seenLog !== A.VERSION ? '' : 'none';
    }
  };

  // ---------- действия кнопок ----------
  const actions = {
    build: function (t) { A.startBuild(t); },
    alloc: function (arg) {
      const part = arg.split(':'), t = part[0], d = parseInt(part[1], 10), al = A.state.alloc;
      let w = 0;
      w = A.count('worker');
      const sum = al.leaf + al.mushroom + al.nut;
      if (d > 0) { if (sum >= w) return; al[t]++; } else if (al[t] > 0) al[t]--;
      A.Ent.assignJobs();
      A.Save.mark();
      A.Audio.click();
    },
    bsub: function (k) { UI.subs = UI.subs || { plants: 'leaves', creatures: 'arachnids' }; UI.subs[UI.bestTab || 'plants'] = k; UI.bestSel = null; UI.openSheet('bestiary', true); },
    openbest: function () { UI.openSheet('bestiary'); },
    qroom: function (r) { UI.qRoom = r; UI.openSheet('quests', true); },
    zoomtoggle: function () {
      const st = A.state.settings;
      st.zoomOn = st.zoomOn === false;
      if (!st.zoomOn) A.setZoom(1);
      UI.syncZoom(); A.Audio.click(); A.Save.mark();
    },
    logsel: function (i) { UI.logSel = parseInt(i, 10) || 0; UI.openSheet('changelog', true); },
    openlog: function () { UI.openSheet('changelog'); },
    bopen: function (id) { UI.bestSel = id; UI.openSheet('bestiary', true); },
    bback: function () { UI.bestSel = null; UI.openSheet('bestiary', true); },
    order: function (k) { A.orderAnt(k); },
    claim: function (id) { A.claimQuest(id); },
    lang: function (l) { setLang(l); },
    sound: function () { A.state.settings.sound = !A.state.settings.sound; A.Audio.click(); },
    music: function () { A.state.settings.music = !A.state.settings.music; A.Audio.click(); },
    btab: function (t) { UI.bestTab = t; UI.bestSel = null; UI.openSheet('bestiary', true); },
    savenow: function () { A.Save.save() ; UI.toast(A.t('toast_saved')); },
    export: function () {
      const code = A.Save.exportCode(), ta = $('save-code');
      ta.value = code; ta.focus(); ta.select();
      try { if (navigator.clipboard) navigator.clipboard.writeText(code); } catch (e) { /* ignore */ }
      UI.toast(A.t('toast_code'));
    },
    import: function () {
      if (!A.Save.importCode($('save-code').value)) { UI.toast(A.t('toast_badcode')); return; }
      A.started = false;                         // чтобы выход из игры не затёр загруженный прогресс
      location.reload();
    },
    fullscreen: function () {
      const st = A.state.settings;
      st.fullscreen = !st.fullscreen;
      A.Audio.click();
      if (st.fullscreen) A.Display.enter();
      else { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* ignore */ } }
    },
    reset: function () {
      if (!UI.resetArmed) { UI.resetArmed = true; return; }
      A.Save.reset();
      A.started = false;
      location.reload();
    }
  };

  function setLang(l) {
    A.lang = l;
    A.state.settings.lang = l;
    UI.applyLang();
    if (UI.current) UI.openSheet(UI.current, true);
    A.Audio.click();
  }

  UI.applyLang = function () {
    document.documentElement.lang = A.lang;
    $('tagline').textContent = A.t('tagline');
    $('btn-play').textContent = A.t('play');                // игра сама загружает данные игрока
    $('ver').textContent = A.t('version', A.VERSION);
    const names = { colony: 'colony', army: 'army', alloc: 'alloc', ants: 'ants', bestiary: 'bestiary', quests: 'quests', settings: 'settings', changelog: 'changelog' };
    document.querySelectorAll('[data-open]').forEach(function (b) { b.setAttribute('aria-label', A.t(names[b.dataset.open])); });
    $('btn-gather').setAttribute('aria-label', A.t('gather_btn'));
  };

  UI.openSheet = function (name, keep) {
    if (UI.current === name && !keep) { UI.closeSheet(); return; }
    UI.current = name;
    UI.resetArmed = false;
    title.textContent = A.t(name);
    if (name === 'changelog') { A.state.seenLog = A.VERSION; A.Save.mark(); UI.syncLogDot(); }
    body.innerHTML = builders[name]();
    body.scrollTop = 0;
    refreshers[name]();
    body.querySelectorAll('canvas[data-kind]').forEach(function (cv) { A.drawPreview(cv, cv.dataset.kind, parseFloat(cv.dataset.mul) || 1); });
    sheet.classList.add('open');
    backdrop.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    if (!keep) A.Audio.click();
  };

  UI.closeSheet = function () {
    UI.current = null;
    sheet.classList.remove('open');
    backdrop.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
  };

  UI.refresh = function () {
    if (UI.current) refreshers[UI.current]();
    if (UI.mapOpen) A.drawBigMap(mapCv);
  };

  // ---------- HUD ----------
  UI.updateHud = function () {
    const s = A.state;
    ['leaf', 'nut', 'mushroom'].forEach(function (t) {
      const cap = A.storeCap(t);
      setText('r-' + t, cap ? s.res[t] + '/' + cap : '—');      // «—»: камера хранения ещё не построена
    });
    setText('r-ants', String(A.antCount()));
    UI.syncLogDot();
    setText('r-clock', A.inside ? '⛏️' : A.Weather.icon());
    // красные муравьи: жива ли колония или через сколько возродится
    setText('red-txt', A.Red.alive() ? A.t('red_alive') : A.fmtClock(A.Red.respawnIn()));
    setText('rally-badge', s.rally ? String(A.rallyGroup.length) : '');
    UI.syncZoom();
  };

  // ---------- полная карта ----------
  let mapCv = null;
  function sizeMap() {
    const bb = A.World.bb, aw = bb.x1 - bb.x0, ah = bb.y1 - bb.y0;
    const k = Math.min(A.Display.w * 0.88 / aw, A.Display.h * 0.74 / ah), dpr = Math.min(2, window.devicePixelRatio || 1);
    mapCv.style.width = Math.round(aw * k) + 'px'; mapCv.style.height = Math.round(ah * k) + 'px';
    mapCv.width = Math.round(aw * k * dpr); mapCv.height = Math.round(ah * k * dpr);
  }
  UI.openMap = function () {
    if (A.inside) return;
    UI.closeSheet();
    mapCv = $('bigmap-cv');
    $('bm-legend').innerHTML =
      '<span><i style="background:#fff"></i>' + A.t('lg_player') + '</span><span><i style="background:#7a5230"></i>' + A.t('lg_nest') + '</span>' +
      '<span><i style="background:#8be36a"></i>🍃</span><span><i style="background:#e0a45e"></i>🌰</span><span><i style="background:#ff6b57"></i>🍄</span>' +
      '<span><i style="background:#101010"></i>' + A.t('lg_ants') + '</span><span><i style="background:#000;width:13px;height:13px;vertical-align:-2px"></i>' + A.t('lg_soldiers') + '</span>' +
      '<span><i style="background:#c9c9d4"></i>' + A.t('lg_spider') + '</span>';
    $('bigmap').classList.remove('hidden');
    UI.mapOpen = true;
    sizeMap();
    A.drawBigMap(mapCv);
    A.Audio.click();
  };
  UI.closeMap = function () {
    UI.mapOpen = false;
    $('bigmap').classList.add('hidden');
  };

  // Красная точка у «Настроек», пока игрок не открыл журнал новой версии
  let dotState = null;
  UI.syncLogDot = function () {
    const v = A.state.seenLog !== A.VERSION;
    if (v === dotState) return;
    dotState = v;
    const b = document.querySelector('[data-open=settings]');
    if (b) b.classList.toggle('dot', v);
    const n = $('log-new'); if (n) n.style.display = v ? '' : 'none';
  };

  // Масштаб можно выключить в настройках
  let zoomShown = null;
  UI.syncZoom = function () {
    const on = A.state.settings.zoomOn !== false;
    if (zoomShown === on) return;
    zoomShown = on;
    $('zoom').style.display = on ? '' : 'none';
  };

  // Кнопка «Пометить источник» видна, пока касаешься ресурса; «Взять» — в камере хранения
  let markVis = null, markSet = null;
  UI.setMarkVisible = function (node) {
    const v = !!node, set = !!(node && node.marked);
    if (markVis !== v) { markVis = v; $('btn-mark').classList.toggle('off', !v); }
    if (markSet !== set) { markSet = set; $('btn-mark').classList.toggle('set', set); }
  };
  let takeVis = null;
  UI.setTakeVisible = function (v) {
    if (takeVis === v) return;
    takeVis = v; $('btn-take').classList.toggle('off', !v);
  };

  // Кнопка «Комнаты» видна, пока игрок стоит рядом с королевой: здесь строят и улучшают комнаты
  let queenVis = null;
  UI.setQueenVisible = function (v) {
    if (queenVis === v) return;
    queenVis = v;
    $('btn-queen').classList.toggle('off', !v);
  };

  // Кнопка «Выбросить» видна, пока что-то несёшь
  let dropVis = null;
  UI.setDropVisible = function (v) {
    if (dropVis === v) return;
    dropVis = v;
    $('btn-drop').classList.toggle('off', !v);
  };

  // Кнопка «Собирать» видна только пока игрок касается хитбокса ресурса
  let gatherReady = null;
  UI.setGatherReady = function (v) {
    if (gatherReady === v) return;
    gatherReady = v;
    const b = $('btn-gather');
    b.classList.toggle('off', !v);
    if (!v) { b.classList.remove('down'); A.Input.gatherBtn = false; }
  };

  UI.syncRally = function () {
    $('btn-rally').classList.toggle('on', !!A.state.rally);
  };

  UI.toast = function (text) {
    if (!toasts) return;
    while (toasts.children.length >= 3) toasts.removeChild(toasts.firstChild);
    const d = document.createElement('div');
    d.className = 'toast';
    d.textContent = text;
    toasts.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2600);
  };

  let hintTimer = null;
  UI.hint = function (text, ms) {
    if (!hintEl) return;
    hintEl.textContent = text;
    hintEl.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { hintEl.classList.remove('show'); }, ms || 8000);
  };

  UI.init = function () {
    sheet = $('sheet'); body = $('sheet-body'); title = $('sheet-title');
    backdrop = $('backdrop'); toasts = $('toasts'); hintEl = $('hint');

    document.querySelectorAll('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () { UI.openSheet(b.dataset.open); });
    });
    $('btn-queen').addEventListener('click', function () { UI.openSheet('colony'); });
    $('btn-mark').addEventListener('click', function () { const n = A.Ent.player.touch; if (n) A.toggleMark(n); });
    $('btn-take').addEventListener('click', function () { if (A.takeType) A.takeFromStore(A.takeType); });
    // число рабочих на ресурсе можно вписать вручную
    $('sheet-body').addEventListener('change', function (e) {
      const t = e.target;
      if (!t.classList || !t.classList.contains('numin')) return;
      const al = A.state.alloc, key = t.dataset.t, w = A.count('worker');
      const others = al.leaf + al.mushroom + al.nut - al[key];
      al[key] = Math.max(0, Math.min(Math.max(0, w - others), parseInt(t.value, 10) || 0));
      t.value = al[key];
      A.Ent.assignJobs(); A.Save.mark();
    });
    $('sheet-body').addEventListener('keydown', function (e) { if (e.target.classList && e.target.classList.contains('numin') && e.key === 'Enter') e.target.blur(); });
    $('sheet-body').addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('numin')) e.target.select(); });

    // масштаб: кнопки +/−, щипок двумя пальцами, колесо мыши
    function zoomBy(k) { if (A.state.settings.zoomOn === false) return; A.setZoom((A.state.settings.zoom || 1) * k); }
    $('zoom-in').addEventListener('click', function () { zoomBy(1.2); A.Audio.click(); });
    $('zoom-out').addEventListener('click', function () { zoomBy(1 / 1.2); A.Audio.click(); });
    const cv = $('game'), pts = new Map();
    let d0 = 0, z0 = 1;
    function pdist() { const v = Array.from(pts.values()); return Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) || 1; }
    cv.addEventListener('pointerdown', function (e) { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { d0 = pdist(); z0 = A.state.settings.zoom || 1; } });
    cv.addEventListener('pointermove', function (e) {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && A.started && A.state.settings.zoomOn !== false) A.setZoom(z0 * pdist() / d0);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { cv.addEventListener(n, function (e) { pts.delete(e.pointerId); }); });
    cv.addEventListener('wheel', function (e) { if (!A.started) return; e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: false });
    $('mini').addEventListener('click', function () { UI.openMap(); });          // нажатие на миникарту открывает полную карту
    $('bigmap').addEventListener('click', function () { UI.closeMap(); });
    $('bigmap-close').addEventListener('click', function (e) { e.stopPropagation(); UI.closeMap(); });
    $('sheet-close').addEventListener('click', function () { UI.closeSheet(); A.Audio.click(); });
    backdrop.addEventListener('click', function () { UI.closeSheet(); });

    document.addEventListener('keydown', function (e) {
      if (e.code === 'Escape') { if (UI.mapOpen) UI.closeMap(); else if (UI.current) UI.closeSheet(); }
      if ((e.key === '+' || e.key === '=') && A.started && A.state.settings.zoomOn !== false) A.setZoom((A.state.settings.zoom || 1) * 1.15);
      if ((e.key === '-' || e.key === '_') && A.started && A.state.settings.zoomOn !== false) A.setZoom((A.state.settings.zoom || 1) / 1.15);
      if (e.code === 'KeyM' && A.started) { if (UI.mapOpen) UI.closeMap(); else UI.openMap(); }
    });
    body.addEventListener('click', function (e) {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      actions[b.dataset.act](b.dataset.arg);
      UI.refresh();
    });
  };

  UI.actions = actions;
})(window.AWE);
