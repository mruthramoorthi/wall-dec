/**
 * Theme Manager for Inventory ERP
 * Supports 'light' and 'dark' themes matching the deep space navy aesthetic (#0b1120).
 */
const STORAGE_KEY = 'app_theme';

export function getActiveTheme() {
  let stored = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
  return stored === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const selectedTheme = theme === 'dark' ? 'dark' : 'light';

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-theme', selectedTheme);

    if (selectedTheme === 'dark') {
      root.classList.add('theme-dark');
      root.classList.remove('theme-light');
      if (document.body) {
        document.body.classList.add('theme-dark');
        document.body.classList.remove('theme-light');
      }
    } else {
      root.classList.add('theme-light');
      root.classList.remove('theme-dark');
      if (document.body) {
        document.body.classList.add('theme-light');
        document.body.classList.remove('theme-dark');
      }
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, selectedTheme);
  } catch {
    // Ignore storage restrictions
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('app_theme_changed', { detail: { theme: selectedTheme } })
    );
  }

  return selectedTheme;
}

export function toggleTheme() {
  const current = getActiveTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  return applyTheme(next);
}
