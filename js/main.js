(function (A) {
  'use strict';

  const E = A.Ent, C = A.C;
  const $ = function (id) { return document.getElementById(id); };

  let last = 0, clock = 0, uiTimer = 0;

  function startGame() {
    if (A.started) return;
    if (A.state.settings.fullscreen) A.Display.enter();   // полный экран и горизонталь — по нажатию «Играть»
    A.Audio.init();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }   // просим браузер не стирать сохранение
    A.started = true;
    A.running = true;
    $('title').classList.add('gone');
    $('hud').classList.remove('hidden');
    A.resize();
    A.updateCamera();
    A.UI.syncRally();
    A.UI.updateHud();
    if (!A.state.flags.h1) { A.state.flags.h1 = true; A.UI.hint(A.t('hint1'), 11000); }
    // пока игра была закрыта, рабочие добывали ресурсы, а личинки вылуплялись
    if (A.state.savedAt) afkReport(A.afk((Date.now() - A.state.savedAt) / 1000));
    if (A.state.seenLog !== A.VERSION) setTimeout(function () { A.UI.toast(A.t('toast_newver', A.VERSION)); }, 1500);
  }

  // Кнопка «Играть»: заставка → экран загрузки → игра
  const TIPS = ['tip1', 'tip2', 'tip3', 'tip4', 'tip5', 'tip6'];
  function play() {
    if (A.started || A.loading) return;
    A.loading = true;
    if (A.state.settings.fullscreen) A.Display.enter();     // полноэкранный режим нужно запрашивать прямо по нажатию
    A.Audio.init();
    $('title').classList.add('gone');
    $('loading').classList.remove('hidden');
    $('ld-tip').textContent = A.t(TIPS[Math.floor(Math.random() * TIPS.length)]);
    const steps = ['ld_island', 'ld_nest', 'ld_ants', 'ld_weather'];
    let pct = 0, started = false;
    const timer = setInterval(function () {
      pct += 2 + Math.random() * 3;
      $('ld-bar').style.width = Math.min(100, pct) + '%';
      $('ld-text').textContent = A.t(steps[Math.min(steps.length - 1, Math.floor(pct / 26))]) + '…';
      if (pct >= 55 && !started) { started = true; startGame(); }
      if (pct >= 100) {
        clearInterval(timer);
        $('loading').classList.add('fade');
        setTimeout(function () { $('loading').classList.add('hidden'); $('loading').classList.remove('fade'); A.loading = false; }, 500);
      }
    }, 45);
  }

  function afkReport(r) {
    if (!r) return;
    const parts = [];
    ['leaf', 'mushroom', 'nut'].forEach(function (t) { if (r.got[t]) parts.push(A.ICON[t] + ' ' + r.got[t]); });
    if (r.born) parts.push('🐜 ' + r.born);
    if (parts.length) A.UI.toast(A.t('afk_report', A.fmtTime(r.sec), parts.join('  ')));
  }

  function update(dt) {
    A.state.time += dt;
    A.updateDayNight();
    A.Input.poll();
    A.updateBuilds();
    E.update(dt);
    A.fade = Math.max(0, A.fade - dt);
    A.updateCamera();
    A.UI.setGatherReady(!!E.player.near);
    A.UI.setDropVisible(!!E.player.carry);
    A.UI.setQueenVisible(!!(A.inside && A.queenNear));
    A.Weather.update(dt);

    uiTimer -= dt;
    if (uiTimer <= 0) {
      uiTimer = 0.2;
      A.UI.updateHud();
      A.UI.refresh();
    }
    A.Save.tick(dt);
  }

  // Время кадра сглаживаем: редкие «скачки» частоты кадров больше не дёргают движение
  let dtS = 1 / 60;
  function frame(ts) {
    let raw = (ts - last) / 1000;
    last = ts;
    if (raw > 4 && A.running) afkReport(A.afk(raw));     // вкладку надолго сворачивали: рабочие всё это время добывали
    if (!(raw > 0) || raw > 0.25) raw = 1 / 60;          // первый кадр или возврат из фона
    raw = Math.min(raw, 0.1);
    dtS += (raw - dtS) * 0.2;
    const dt = Math.max(0.004, Math.min(0.05, dtS));
    clock += raw;
    if (A.running) update(dt);
    else { A.Weather.update(dt); A.updateCamera(); }              // на заставке: мир живёт, погода меняется, камера облетает гнездо
    A.render(clock);
    requestAnimationFrame(frame);
  }

  function init() {
    A.state = A.Save.load();
    A.lang = A.state.settings.lang === 'en' ? 'en' : 'ru';

    A.World.init(A.state.nodes);
    A.Red.init();
    E.initPlayer();
    const sp = A.state.player;               // положение игрока из сохранения
    if (sp && !A.World.blocked(sp.x, sp.y, 8)) {
      const P = E.player;
      P.x = sp.x; P.y = sp.y;
      if (sp.hp > 0) P.hp = Math.min(P.maxhp, sp.hp);
      if (sp.carry) { P.carry = sp.carry; P.carrySub = sp.carrySub || null; }
    }
    E.initSpiders();

    // восстанавливаем муравьёв из сохранения: нераспределённые рабочие — в комнате королевы, остальные — у гнезда
    (A.state.ants || []).forEach(function (r) {
      if (r.k === 'worker' && r.h === 'q') E.spawnAnt('worker', 'queen');
      else {
        const a = E.spawnAnt(r.k === 'soldier' ? 'soldier' : 'worker', 'out');
        const ang = Math.random() * 6.28, rad = 70 + Math.random() * 80;
        a.x = C.NEST.x + Math.cos(ang) * rad; a.y = C.NEST.y + Math.sin(ang) * rad;
      }
    });

    A.UI.init();
    A.UI.applyLang();
    A.resize();
    A.updateDayNight();
    A.updateCamera();

    document.addEventListener('visibilitychange', function () { if (document.hidden) A.Save.save(); });
    window.addEventListener('pagehide', function () { A.Save.save(); });

    // заставка
    if (A.Save.has()) $('btn-new').classList.remove('hidden');
    $('btn-play').addEventListener('click', play);
    $('btn-new').addEventListener('click', function () {
      if (!A.UI.newArmed) {
        A.UI.newArmed = true;
        A.UI.applyLang();
        return;
      }
      A.Save.reset();
      location.reload();
    });

    requestAnimationFrame(frame);
  }

  // Для отладки из консоли: AWE.debug.give(100)
  A.debug = {
    give: function (n) { for (const k in A.state.res) A.state.res[k] = Math.min(A.storeCap(k), A.state.res[k] + n); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window.AWE);
