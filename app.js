(function () {
  'use strict';

  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.nav-btn'));
  var status = document.getElementById('status');

  var byTarget = {};
  shots.forEach(function (shot) { byTarget[shot.dataset.screen] = shot; });

  var current = 'home';

  function show(target) {
    if (!byTarget[target] || target === current) return;

    shots.forEach(function (shot) {
      var active = shot.dataset.screen === target;
      shot.classList.toggle('is-active', active);
      if (active) {
        shot.removeAttribute('aria-hidden');
      } else {
        shot.setAttribute('aria-hidden', 'true');
      }
    });

    buttons.forEach(function (btn) {
      var active = btn.dataset.target === target;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
    });

    current = target;

    var label = byTarget[target].dataset.label;
    if (status) status.textContent = 'Showing ' + label + ' screen';
  }

  // Keep the first screen's state consistent with the markup.
  shots.forEach(function (shot) {
    if (!shot.classList.contains('is-active')) shot.setAttribute('aria-hidden', 'true');
  });

  buttons.forEach(function (btn, index) {
    btn.addEventListener('click', function () {
      show(btn.dataset.target);
    });

    btn.addEventListener('keydown', function (event) {
      var next = null;
      var key = event.key;

      if (key === 'ArrowRight' || key === 'ArrowDown') {
        next = (index + 1) % buttons.length;
      } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
        next = (index - 1 + buttons.length) % buttons.length;
      } else if (key === 'Home') {
        next = 0;
      } else if (key === 'End') {
        next = buttons.length - 1;
      }

      if (next === null) return;
      event.preventDefault();
      var target = buttons[next];
      target.focus();
      show(target.dataset.target);
    });
  });

  // Decode every screen up front so the first switch never flashes an empty frame.
  shots.forEach(function (shot) {
    if (shot.decode) {
      shot.decode().catch(function () {});
    }
  });
})();
