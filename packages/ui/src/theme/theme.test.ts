/** @vitest-environment happy-dom */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { THEME_STORAGE_KEY, applyTheme, resolveInitialTheme, toggleTheme } from './theme.js';

const memory = new Map<string, string>();

beforeEach(() => {
  memory.clear();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
      removeItem: (key: string) => {
        memory.delete(key);
      },
      clear: () => memory.clear(),
    },
  });
});

afterEach(() => {
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.classList.remove('dark', 'light');
});

describe('theme', () => {
  it('applies data-theme and class on documentElement', () => {
    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('toggles between light and dark', () => {
    applyTheme('light');
    expect(toggleTheme('light')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(toggleTheme('dark')).toBe('light');
  });

  it('resolves stored theme over the dark default', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    expect(resolveInitialTheme()).toBe('light');
  });

  it('defaults to dark when storage is empty', () => {
    expect(resolveInitialTheme()).toBe('dark');
  });
});
