// Runs synchronously in <head> before first paint so the page never flashes
// the wrong theme. Keep STORAGE_KEY and the default in sync with src/app/theme.ts.
(function () {
  'use strict';
  var STORAGE_KEY = 'thethtwe-tools:theme';
  var preference = 'dark';
  try {
    var stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light' || stored === 'system') preference = stored;
  } catch {
    // Storage blocked (e.g. strict privacy mode) — fall back to the default.
  }
  var isDark =
    preference === 'dark' ||
    (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  var root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
})();
