(function (A) {
  'use strict';

  const C = A.C;
  const $ = function (id) { return document.getElementById(id); };

  const UI = A.UI = { current: null, resetArmed: false };

  let sheet, body, title, backdrop, toasts, hintEl;
  const hudCache = {};

  // Что показывает бестиарий: растения (виды листьев) и существа (паук)
  const BEST = {
    plants: [
      { id: 'pine', kind: 'leaf:pine', leaf: 'pine' },
      { id: 'birch', kind: 'leaf:birch', leaf: 'birch' },
      { id: 'maple', kind: 'leaf:maple', leaf: 'maple' }
    ],
    creatures: [
      { id: 'spider', kind: 'spider' }
    ]
  };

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

  function rewardHTML(r) {
    return Object.keys(r).map(function (k) { return '<span class="chip gain">+' + r[k] + A.ICON[k] + '</span>'; }).join('');
  }

  // ---------- построение панелей (один раз при открытии) ----------
  const builders = {
    colony: function () {
      let h = '';
      A.STORES.forEach(function (t) {
        h += '<div class="card">' +
          '<div class="card-h"><b>' + A.t('room_' + t) + '</b><span class="lv" id="lv-' + t + '"></span></div>' +
          '<p id="eff-' + t + '"></p><div class="bar" id="bbw-' + t + '"><i id="bb-' + t + '"></i></div>' +
          '<div class="row"><span class="costs" id="cost-' + t + '"></span>' +
          '<button class="btn" id="btn-' + t + '" data-act="build" data-arg="' + t + '"></button></div></div>';
      });
      ['nursery', 'barracks'].forEach(function (r) {
        h += '<div class="card">' +
          '<div class="card-h"><b>' + A.t('room_' + r) + '</b><span class="lv" id="lv-' + r + '"></span></div>' +
          '<p id="eff-' + r + '"></p>' +
          '<div class="row"><span class="costs" id="cost-' + r + '"></span>' +
          '<button class="btn" id="btn-' + r + '" data-act="upgrade" data-arg="' + r + '">' + A.t('upgrade') + '</button></div></div>';
      });
      return h;
    },
    army: function () {
      let h = '<p class="cap" id="army-cap"></p>';
      h += '<div class="card"><div class="prev"><canvas class="ant-prev" data-kind="queen" width="240" height="144"></canvas>' +
        '<div><div class="card-h"><b>' + A.t('queen') + '</b></div><p>' + A.t('queen_d') + '</p></div></div></div>';
      ['worker', 'soldier'].forEach(function (k) {
        h += '<div class="card"><div class="prev"><canvas class="ant-prev" data-kind="' + k + '" width="240" height="144"></canvas>' +
          '<div><div class="card-h"><b>' + A.t(k + 's') + '</b><span class="lv" id="n-' + k + '"></span></div><p>' + A.t(k + 's_d') + '</p></div></div>' +
          '<div class="row"><span class="costs" id="acost-' + k + '"></span>' +
          '<button class="btn" id="abtn-' + k + '" data-act="order" data-arg="' + k + '">' + A.t('make_' + k) + '</button></div>' +
          '</div>';
      });
      h += '<div class="card"><div class="card-h"><b>' + A.t('al_title') + '</b><span class="lv" id="al-free"></span></div><p>' + A.t('al_info') + '</p>';
      ['leaf', 'mushroom', 'nut'].forEach(function (t) {
        h += '<div class="row alrow"><div class="al-name">' + A.ICON[t] + ' ' + A.t('al_' + t) + '<small id="aln-' + t + '"></small></div>' +
          '<div class="stepper"><button class="btn sm" id="alm-' + t + '" data-act="alloc" data-arg="' + t + ':-1">−</button>' +
          '<b id="al-' + t + '">0</b>' +
          '<button class="btn sm" id="alp-' + t + '" data-act="alloc" data-arg="' + t + ':1">+</button></div></div>';
      });
      h += '</div>';
      h += '<div class="card"><div class="card-h"><b>' + A.t('queue_title') + '</b></div><div id="queue"></div></div>';
      return h;
    },
    bestiary: function () {
      const tab = UI.bestTab || 'plants';
      const sel = UI.bestSel && BEST[tab].find(function (x) { return x.id === UI.bestSel; });
      if (sel) {                                    // подробная карточка
        let stat = '';
        if (sel.leaf) {
          const l = C.LEAVES.find(function (x) { return x.id === sel.leaf; });
          stat = A.t('b_stats_leaf', Math.round(l.chance * 100), l.min, l.max);
        }
        return '<button class="btn ghost back" data-act="bback">← ' + A.t('back') + '</button>' +
          '<div class="card"><canvas class="ant-prev big" data-kind="' + sel.kind + '" data-mul="2" width="480" height="288"></canvas>' +
          '<div class="card-h" style="margin-top:10px"><b>' + A.t('b_' + sel.id + '_name') + '</b></div>' +
          (stat ? '<div class="costs" style="margin-top:6px"><span class="chip gain">' + stat + '</span></div>' : '') +
          '<p>' + A.t('b_' + sel.id + '_d') + '</p></div>';
      }
      let h = '<div class="seg tabs">' +
        '<button class="btn' + (tab === 'plants' ? ' active' : '') + '" data-act="btab" data-arg="plants">' + A.t('plants') + '</button>' +
        '<button class="btn' + (tab === 'creatures' ? ' active' : '') + '" data-act="btab" data-arg="creatures">' + A.t('creatures') + '</button></div>';
      h += '<div class="grid">';
      BEST[tab].forEach(function (e) {              // только картинка и название: подробности по нажатию
        h += '<button class="tile" data-act="bopen" data-arg="' + e.id + '" aria-label="' + A.t('b_' + e.id + '_name') + '">' +
          '<canvas data-kind="' + e.kind + '" width="240" height="144"></canvas><span>' + A.t('b_' + e.id + '_name') + '</span></button>';
      });
      return h + '</div>';
    },
    quests: function () {
      return C.QUESTS.map(function (q) {
        return '<div class="card" id="q-' + q.id + '">' +
          '<div class="card-h"><b>' + A.t('q_' + q.stat, q.target) + '</b><span class="lv" id="qp-' + q.id + '"></span></div>' +
          '<div class="bar"><i id="qb-' + q.id + '"></i></div>' +
          '<div class="row"><span class="costs">' + rewardHTML(q.reward) + '</span>' +
          '<button class="btn" id="qbtn-' + q.id + '" data-act="claim" data-arg="' + q.id + '">' + A.t('claim') + '</button></div>' +
          '</div>';
      }).join('');
    },
    settings: function () {
      return '<div class="card"><div class="card-h"><b>' + A.t('lang') + '</b></div>' +
        '<div class="seg"><button class="btn" id="lang-ru" data-act="lang" data-arg="ru">Русский</button>' +
        '<button class="btn" id="lang-en" data-act="lang" data-arg="en">English</button></div></div>' +
        '<div class="card"><div class="row"><b>' + A.t('sound') + '</b><button class="btn tg" id="tg-sound" data-act="sound"></button></div></div>' +
        '<div class="card"><div class="row"><b>' + A.t('music') + '</b><button class="btn tg" id="tg-music" data-act="music"></button></div></div>' +
        '<div class="card"><div class="row"><b>' + A.t('fullscreen') + '</b><button class="btn tg" id="tg-full" data-act="fullscreen"></button></div></div>' +
        '<div class="card"><div class="card-h"><b>' + A.t('save_title') + '</b></div>' +
        '<p>' + A.t('save_info') + ' <span id="save-last"></span></p>' +
        '<div class="seg"><button class="btn" data-act="savenow">' + A.t('save_now') + '</button>' +
        '<button class="btn" data-act="export">' + A.t('save_code') + '</button></div>' +
        '<textarea class="code" id="save-code" rows="3" spellcheck="false" placeholder="' + A.t('save_ph') + '"></textarea>' +
        '<button class="btn wide" style="margin-top:8px" data-act="import">' + A.t('save_load') + '</button></div>' +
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
      A.STORES.forEach(function (t) {
        const lv = s.rooms[t], b = s.build[t], max = lv >= C.MAX_LEVEL, cap = A.storeCap(t);
        setTxt('lv-' + t, lv ? A.t('level', lv) : A.t('st_none'));
        let html = lv ? A.t('st_stored', s.res[t], cap) + '<br>' : '';
        let pct = 0;
        if (b) {
          const left = (b.end - Date.now()) / 1000;
          pct = Math.max(0, Math.min(100, (1 - left / b.total) * 100));
          html += A.t('st_building', b.to, A.fmtTime(left));
        } else if (max) html += A.t('maxlvl');
        else if (lv) html += A.t('st_next', lv + 1, A.storeCap(t, lv + 1), cap, A.fmtTime(A.storeTime(t, lv + 1)));
        else html += A.t('st_next0', A.storeCap(t, 1), A.fmtTime(A.storeTime(t, 1)));
        setHTML('eff-' + t, html);
        $('bbw-' + t).style.display = b ? '' : 'none';
        $('bb-' + t).style.width = pct.toFixed(1) + '%';
        const next = max ? null : A.storeCost(t, lv + 1);
        setHTML('cost-' + t, b || max ? '' : costHTML(next));
        setTxt('btn-' + t, b ? A.t('building') : max ? A.t('maxlvl') : A.t(lv ? 'upgrade' : 'build'));
        setDisabled('btn-' + t, !!b || max || !A.canAfford(next || {}));
      });
      ['nursery', 'barracks'].forEach(function (r) {
        const lv = s.rooms[r], max = lv >= C.MAX_LEVEL;
        setTxt('lv-' + r, A.t('level', lv));
        let eff;
        if (r === 'nursery') eff = max ? A.t('eff_nursery_max', A.nurseryCap(lv)) : A.t('eff_nursery', A.nurseryCap(lv), A.nurseryCap(lv + 1));
        else eff = max ? A.t('eff_barracks_max', A.soldierDmg(lv), A.soldierHp(lv)) : A.t('eff_barracks', A.soldierDmg(lv), A.soldierDmg(lv + 1), A.soldierHp(lv), A.soldierHp(lv + 1));
        setTxt('eff-' + r, eff);
        setHTML('cost-' + r, max ? '<span class="chip">' + A.t('maxlvl') + '</span>' : costHTML(A.roomCost(r, lv)));
        setDisabled('btn-' + r, max || !A.canAfford(A.roomCost(r, lv)));
      });
    },
    army: function () {
      const s = A.state;
      let w = 0, so = 0;
      A.Ent.ants.forEach(function (a) { if (a.kind === 'soldier') so++; else w++; });
      setTxt('army-cap', A.t('ants_cap', A.antCount(), A.nurseryCap(s.rooms.nursery)));
      setTxt('n-worker', w);
      setTxt('n-soldier', so);
      const full = A.antCount() >= A.nurseryCap(s.rooms.nursery);
      ['worker', 'soldier'].forEach(function (k) {
        setHTML('acost-' + k, costHTML(C.ANT[k].cost));
        setDisabled('abtn-' + k, full || !A.canAfford(C.ANT[k].cost));
      });
      const al = s.alloc, sum = al.leaf + al.mushroom + al.nut, free = Math.max(0, w - sum);
      setTxt('al-free', A.t('al_free', free));
      ['leaf', 'mushroom', 'nut'].forEach(function (t) {
        setTxt('al-' + t, al[t]);
        setDisabled('alm-' + t, al[t] <= 0);
        setDisabled('alp-' + t, free <= 0);
        setTxt('aln-' + t, !A.storeCap(t) ? A.t('al_nostore') : (A.storeFree(t) ? '' : A.t('al_full')));
      });
      const q = $('queue');
      if (q) {
        q.innerHTML = s.queue.length ? s.queue.map(function (it) {
          const p = Math.max(0, Math.min(1, 1 - it.t / it.total));
          return '<div class="qrow"><span>' + A.t('larva_' + it.kind) + '</span><div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div></div>';
        }).join('') : '<p class="cap">' + A.t('queue_empty') + '</p>';
      }
    },
    quests: function () {
      C.QUESTS.forEach(function (q) {
        const pr = Math.min(q.target, A.questProgress(q));
        const done = !!A.state.claimed[q.id];
        setTxt('qp-' + q.id, pr + ' / ' + q.target);
        const b = $('qb-' + q.id);
        if (b) b.style.width = Math.round(pr / q.target * 100) + '%';
        const btn = $('qbtn-' + q.id);
        if (btn) {
          const txt = done ? A.t('claimed') : A.t('claim');
          if (btn.textContent !== txt) btn.textContent = txt;
          setDisabled('qbtn-' + q.id, done || pr < q.target);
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
      const t = A.state.savedAt ? new Date(A.state.savedAt).toLocaleTimeString() : '—';
      setTxt('save-last', A.t('save_last', t));
      $('tg-full').classList.toggle('active', !!st.fullscreen);
      $('tg-sound').classList.toggle('active', st.sound);
      $('tg-music').classList.toggle('active', st.music);
      setTxt('btn-reset', A.t(UI.resetArmed ? 'reset_confirm' : 'reset'));
    }
  };

  // ---------- действия кнопок ----------
  const actions = {
    upgrade: function (r) { A.upgradeRoom(r); },
    build: function (t) { A.startBuild(t); },
    alloc: function (arg) {
      const part = arg.split(':'), t = part[0], d = parseInt(part[1], 10), al = A.state.alloc;
      let w = 0;
      A.Ent.ants.forEach(function (a) { if (a.kind === 'worker') w++; });
      const sum = al.leaf + al.mushroom + al.nut;
      if (d > 0) { if (sum >= w) return; al[t]++; } else if (al[t] > 0) al[t]--;
      A.Ent.assignJobs();
      A.Save.mark();
      A.Audio.click();
    },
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
    $('btn-play').textContent = A.t(A.Save.has() ? 'continue' : 'play');
    $('btn-new').textContent = A.t(UI.newArmed ? 'reset_confirm' : 'newgame');
    $('ver').textContent = A.t('version', A.VERSION);
    const names = { colony: 'colony', army: 'army', bestiary: 'bestiary', quests: 'quests', settings: 'settings' };
    document.querySelectorAll('[data-open]').forEach(function (b) { b.setAttribute('aria-label', A.t(names[b.dataset.open])); });
    $('btn-gather').setAttribute('aria-label', A.t('gather_btn'));
  };

  UI.openSheet = function (name, keep) {
    if (UI.current === name && !keep) { UI.closeSheet(); return; }
    UI.current = name;
    UI.resetArmed = false;
    title.textContent = A.t(name);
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
    setText('r-ants', A.antCount() + '/' + A.nurseryCap(s.rooms.nursery));
    setText('r-clock', A.inside ? '⛏️' : (A.night > 0.5 ? '🌙' : '☀️'));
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
      '<span><i style="background:#101010"></i>' + A.t('lg_ants') + '</span><span><i style="background:#ff8a5c"></i>' + A.t('lg_soldiers') + '</span>' +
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
    $('mini').addEventListener('click', function () { UI.openMap(); });          // нажатие на миникарту открывает полную карту
    $('bigmap').addEventListener('click', function () { UI.closeMap(); });
    $('bigmap-close').addEventListener('click', function (e) { e.stopPropagation(); UI.closeMap(); });
    $('sheet-close').addEventListener('click', function () { UI.closeSheet(); A.Audio.click(); });
    backdrop.addEventListener('click', function () { UI.closeSheet(); });

    document.addEventListener('keydown', function (e) {
      if (e.code === 'Escape') { if (UI.mapOpen) UI.closeMap(); else if (UI.current) UI.closeSheet(); }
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
