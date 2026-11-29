import { useState } from 'react';

import { Button } from '../primitives/Button.js';
import { applyTheme, resolveInitialTheme, toggleTheme, type BalloonsTheme } from './theme.js';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setTheme] = useState<BalloonsTheme>(() => {
    const initial = resolveInitialTheme();
    applyTheme(initial);
    return initial;
  });

  return (
    <Button
      variant="secondary"
      size="sm"
      className={className}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => setTheme((prev) => toggleTheme(prev))}
    >
      {theme === 'dark' ? 'Light' : 'Dark'}
    </Button>
  );
}
