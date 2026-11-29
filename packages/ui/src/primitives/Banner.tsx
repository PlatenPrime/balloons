import type { ReactNode } from 'react';

const toneClass = {
  info: 'border-info/30 bg-info/10 text-foreground',
  success: 'border-success/30 bg-success/10 text-foreground',
  error: 'border-danger/30 bg-danger/10 text-foreground',
  warn: 'border-warning/40 bg-warning/15 text-foreground',
} as const;

export type BannerTone = keyof typeof toneClass;

export function Banner({ children, tone = 'info' }: { children: ReactNode; tone?: BannerTone }) {
  return (
    <div className={`bb-glass rounded-xl border px-3 py-2 text-sm ${toneClass[tone]}`}>
      {children}
    </div>
  );
}
