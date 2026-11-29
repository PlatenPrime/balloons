import type { ReactNode } from 'react';

export function FilterBar({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={['bb-panel flex flex-wrap items-end gap-3 rounded-xl p-4', className].join(' ')}
    >
      {children}
    </div>
  );
}
