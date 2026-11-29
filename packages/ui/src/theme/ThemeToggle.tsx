import { useEffect, useState } from 'react';

import { applyTheme, resolveInitialTheme, toggleTheme, type BalloonsTheme } from './theme.js';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setTheme] = useState<BalloonsTheme>('light');

  useEffect(() => {
    const initial = resolveInitialTheme();
    applyTheme(initial);
    setTheme(initial);
  }, []);

  return (
    <button
      type="button"
      className={[
        'bb-glass inline-flex items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent/15',
        className,
      ].join(' ')}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => setTheme((prev) => toggleTheme(prev))}
    >
      {theme === 'dark' ? 'Light' : 'Dark'}
    </button>
  );
}
