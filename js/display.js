(function (A) {
  'use strict';

  // Полный экран, горизонтальная ориентация и запасной поворот картинки для телефонов,
  // которые не дают заблокировать ориентацию (например, iPhone).
  const D = A.Display = { rot: false, w: 800, h: 360, lastTry: 0 };
  const root = document.documentElement;
  const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  D.isFullscreen = isFs;

  D.layout = function () {
    const app = document.getElementById('app');
    const W = window.innerWidth, H = window.innerHeight;
    D.rot = coarse && H > W;                 // портрет на телефоне -> поворачиваем игру на бок
    app.classList.toggle('rot', D.rot);
    if (D.rot) {
      app.style.width = H + 'px'; app.style.height = W + 'px'; app.style.left = W + 'px';
    } else {
      app.style.width = ''; app.style.height = ''; app.style.left = '';
    }
    D.w = D.rot ? H : W;
    D.h = D.rot ? W : H;
    app.classList.toggle('short', D.h <= 430);
  };

  D.enter = function () {
    D.lastTry = Date.now();
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    const lock = function () {
      try {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () { /* не поддерживается */ });
      } catch (e) { /* ignore */ }
    };
    let p = null;
    try { if (req && !isFs()) p = req.call(root, { navigationUI: 'hide' }); } catch (e) { /* ignore */ }
    if (p && p.then) p.then(lock).catch(lock); else lock();
  };

  // Если игрок вышел из полноэкранного режима, при следующем касании возвращаем его (только на телефонах)
  document.addEventListener('pointerdown', function () {
    if (!coarse || !A.started || !A.state || !A.state.settings.fullscreen) return;
    if (isFs() || Date.now() - D.lastTry < 2500) return;
    D.enter();
  }, true);

  function relayout() { if (A.resize) A.resize(); else D.layout(); }
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', function () { setTimeout(relayout, 150); });
  document.addEventListener('fullscreenchange', function () { setTimeout(relayout, 100); });
  document.addEventListener('webkitfullscreenchange', function () { setTimeout(relayout, 100); });
})(window.AWE);
