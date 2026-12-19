(function (A) {
  'use strict';

  const E = A.Ent, C = A.C;
  const $ = function (id) { return document.getElementById(id); };

  let last = 0, clock = 0, uiTimer = 0, saveTimer = 0;

  function startGame() {
    if (A.started) return;
    A.Audio.init();
    A.started = true;
    A.running = true;
    $('title').classList.add('gone');
    $('hud').classList.remove('hidden');
    A.resize();
    A.updateCamera(0, true);
    A.UI.syncRally();
    A.UI.updateHud();
    if (!A.state.flags.h1) { A.state.flags.h1 = true; A.UI.hint(A.t('hint1'), 11000); }
  }

  function update(dt) {
    A.state.time += dt;
    A.updateDayNight();
    A.Input.poll();
    E.update(dt);
    A.updateCamera(dt);

    uiTimer -= dt;
    if (uiTimer <= 0) {
      uiTimer = 0.2;
      A.UI.updateHud();
      A.UI.refresh();
    }
    saveTimer -= dt;
    if (saveTimer <= 0) { saveTimer = 8; A.Save.save(); }
  }

  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    clock += dt;
    if (A.running) update(dt);
    A.render(clock);
    requestAnimationFrame(frame);
  }

  function init() {
    A.state = A.Save.load();
    A.lang = A.state.settings.lang === 'en' ? 'en' : 'ru';

    A.World.init();
    E.initPlayer();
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
    A.updateCamera(0, true);

    window.addEventListener('resize', function () { A.resize(); });
    window.addEventListener('orientationchange', function () { setTimeout(A.resize, 200); });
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
    give: function (n) { for (const k in A.state.res) A.state.res[k] = Math.min(A.storageCap(A.state.rooms.storage), A.state.res[k] + n); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window.AWE);
