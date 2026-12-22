(function (A) {
  'use strict';

  const I = A.Input = { mx: 0, my: 0, sx: 0, sy: 0, kx: 0, ky: 0, gather: false, gatherBtn: false, keys: {} };

  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  let R = 48;
  let pid = null, cx = 0, cy = 0;

  function setKnob(dx, dy) { knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }

  function moveStick(e) {
    let dx = e.clientX - cx, dy = e.clientY - cy;
    if (A.Display && A.Display.rot) { const t = dx; dx = dy; dy = -t; } // экран повёрнут на 90°
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    setKnob(dx, dy);
    I.sx = dx / R; I.sy = dy / R;
  }

  function endStick(e) {
    if (e.pointerId !== pid) return;
    pid = null; I.sx = 0; I.sy = 0; setKnob(0, 0);
  }

  stick.addEventListener('pointerdown', function (e) {
    if (pid !== null) return;
    pid = e.pointerId;
    try { stick.setPointerCapture(pid); } catch (err) { /* ignore */ }
    const r = stick.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    R = stick.offsetWidth * 0.375;
    moveStick(e);
    e.preventDefault();
  });
  stick.addEventListener('pointermove', function (e) { if (e.pointerId === pid) { moveStick(e); e.preventDefault(); } });
  stick.addEventListener('pointerup', endStick);
  stick.addEventListener('pointercancel', endStick);
  stick.addEventListener('lostpointercapture', endStick);

  // Кнопка сбора: пока держим и рядом есть еда — муравей собирает её
  const gbtn = document.getElementById('btn-gather');
  let gpid = null;
  gbtn.addEventListener('pointerdown', function (e) {
    gpid = e.pointerId;
    try { gbtn.setPointerCapture(gpid); } catch (err) { /* ignore */ }
    I.gatherBtn = true; gbtn.classList.add('down'); e.preventDefault();
  });
  function gatherEnd(e) {
    if (e.pointerId !== gpid) return;
    gpid = null; I.gatherBtn = false; gbtn.classList.remove('down');
  }
  gbtn.addEventListener('pointerup', gatherEnd);
  gbtn.addEventListener('pointercancel', gatherEnd);
  gbtn.addEventListener('lostpointercapture', gatherEnd);

  // Кнопка «Выбросить» (появляется, когда что-то несёшь)
  document.getElementById('btn-drop').addEventListener('click', function () { A.dropCarry(); });

  // Кнопка сбора солдат
  const rally = document.getElementById('btn-rally');
  rally.addEventListener('click', function () { A.toggleRally(); });

  // Клавиатура (удобно проверять на компьютере)
  window.addEventListener('keydown', function (e) {
    I.keys[e.code] = true;
    if (e.code === 'KeyR' && !e.repeat) A.toggleRally();
    if (e.code === 'KeyQ' && !e.repeat && A.started) A.dropCarry();
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { I.keys[e.code] = false; });
  window.addEventListener('blur', function () { I.keys = {}; });

  window.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // Собираем итоговое направление один раз за кадр
  I.poll = function () {
    const k = I.keys;
    I.kx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
    I.ky = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
    let x = I.sx, y = I.sy;
    if (!x && !y) { x = I.kx; y = I.ky; }
    const m = Math.hypot(x, y);
    if (m < 0.15) { x = 0; y = 0; }
    else if (m > 1) { x /= m; y /= m; }
    I.mx = x; I.my = y;
    I.gather = I.gatherBtn || !!k.Space || !!k.KeyE;
  };
})(window.AWE);
