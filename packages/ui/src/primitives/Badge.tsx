import type { ReactNode } from 'react';
import { Chip } from '@heroui/react';

const toneColor = {
  slate: 'default',
  green: 'success',
  red: 'danger',
  amber: 'warning',
  blue: 'accent',
} as const;

export type BadgeTone = keyof typeof toneColor;

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: BadgeTone }) {
  return (
    <Chip size="sm" variant="soft" color={toneColor[tone]}>
      {children}
    </Chip>
  );
}
