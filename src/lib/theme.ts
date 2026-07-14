export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'payments-splitter:theme';

/** Defaults to light — an unset or corrupted value never falls back to the OS preference. */
export function getStoredTheme(): Theme {
  return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  localStorage.setItem(STORAGE_KEY, theme);
}
