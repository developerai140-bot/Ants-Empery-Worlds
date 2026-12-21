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
    if (!(raw > 0) || raw > 0.25) raw = 1 / 60;          // первый кадр или возврат из фона
    raw = Math.min(raw, 0.1);
    dtS += (raw - dtS) * 0.2;
    const dt = Math.max(0.004, Math.min(0.05, dtS));
    clock += raw;
    if (A.running) update(dt);
    A.render(clock);
    requestAnimationFrame(frame);
  }

  function init() {
    A.state = A.Save.load();
    A.lang = A.state.settings.lang === 'en' ? 'en' : 'ru';

    A.World.init(A.state.nodes);
    E.initPlayer();
    const sp = A.state.player;               // положение игрока из сохранения
    if (sp && !A.World.blocked(sp.x, sp.y, 8)) {
      const P = E.player;
      P.x = sp.x; P.y = sp.y;
      if (sp.hp > 0) P.hp = Math.min(P.maxhp, sp.hp);
      if (sp.carry) { P.carry = sp.carry; P.carrySub = sp.carrySub || null; }
    }
    E.initSpiders();

    // восстанавливаем муравьёв из сохранения
    for (let i = 0; i < Math.max(0, A.state.workers | 0); i++) E.spawnAnt('worker');
    for (let i = 0; i < Math.max(0, A.state.soldiers | 0); i++) E.spawnAnt('soldier');
    // раскидываем по двору, чтобы не стояли в одной точке
    for (const a of E.ants) {
      const ang = Math.random() * 6.28, r = 70 + Math.random() * 80;
      a.x = C.NEST.x + Math.cos(ang) * r; a.y = C.NEST.y + Math.sin(ang) * r;
    }

    A.UI.init();
    A.UI.applyLang();
    A.resize();
    A.updateDayNight();
    A.updateCamera();

    document.addEventListener('visibilitychange', function () { if (document.hidden) A.Save.save(); });
    window.addEventListener('pagehide', function () { A.Save.save(); });

    // заставка
    if (A.Save.has()) $('btn-new').classList.remove('hidden');
    $('btn-play').addEventListener('click', startGame);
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
