/* Arcfield Unified Theme Controller (Light default, optional Dark toggle, zero FOUC) */
(function () {
  'use strict';

  var STORAGE_KEY = 'arcfield-theme';
  var root = document.documentElement;

  function getStoredTheme() {
    try {
      var val = window.localStorage.getItem(STORAGE_KEY);
      if (val === 'dark' || val === 'light') return val;
    } catch (e) {
      // Storage blocked
    }
    return 'light';
  }

  function applyTheme(theme) {
    var mode = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', mode);
    root.style.colorScheme = mode;
    var btns = document.querySelectorAll('[data-theme-toggle]');
    var isEn = root.lang === 'en';
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', String(mode === 'dark'));
      btns[i].setAttribute(
        'aria-label',
        mode === 'dark'
          ? (isEn ? 'Switch to light theme' : 'Zum hellen Design wechseln')
          : (isEn ? 'Switch to dark theme' : 'Zum dunklen Design wechseln')
      );
    }
  }

  // Apply immediately before first paint
  applyTheme(getStoredTheme());

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(getStoredTheme());
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch (e) {
          // Ignore storage error
        }
        applyTheme(next);
      });
    }
  });
})();
