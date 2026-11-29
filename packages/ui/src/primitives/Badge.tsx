import type { ReactNode } from 'react';

const toneClass = {
  slate: 'bg-foreground/10 text-foreground',
  green: 'bg-success/20 text-success',
  red: 'bg-danger/20 text-danger',
  amber: 'bg-warning/25 text-warning-foreground dark:text-warning',
  blue: 'bg-info/20 text-info',
} as const;

export type BadgeTone = keyof typeof toneClass;

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: BadgeTone }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${toneClass[tone]}`}>
      {children}
    </span>
  );
}
