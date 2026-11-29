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
      className={[
        'bb-glass grid gap-3 rounded-xl p-4 sm:grid-cols-2 lg:grid-cols-5',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}
