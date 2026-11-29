export type BalloonsTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'balloons.ui.theme';

function readStorage(key: string): string | null {
  try {
    return window.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage?.setItem(key, value);
  } catch {
    // ignore unavailable storage (SSR / restricted test envs)
  }
}

export function resolveInitialTheme(): BalloonsTheme {
  if (typeof window === 'undefined') return 'light';
  const stored = readStorage(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(theme: BalloonsTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  writeStorage(THEME_STORAGE_KEY, theme);
}

export function toggleTheme(current: BalloonsTheme): BalloonsTheme {
  const next: BalloonsTheme = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}
