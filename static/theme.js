'use strict';

(() => {
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const storageKey = 'tinglan-theme';
  let preference;
  try { preference = localStorage.getItem(storageKey); } catch {}
  if (preference !== 'day' && preference !== 'night') preference = null;

  const applyTheme = () => {
    const theme = preference || (systemTheme.matches ? 'night' : 'day');
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('[data-theme-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
    });
  };

  applyTheme();
  systemTheme.addEventListener('change', applyTheme);
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-theme-choice]').forEach(button => {
      button.addEventListener('click', () => {
        preference = button.dataset.themeChoice;
        try { localStorage.setItem(storageKey, preference); } catch {}
        applyTheme();
      });
    });
    applyTheme();
  });
})();
