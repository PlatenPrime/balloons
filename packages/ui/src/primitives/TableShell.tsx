import type { ReactNode } from 'react';

export function TableShell({ children }: { children: ReactNode }) {
  return (
    <div className="bb-glass overflow-x-auto rounded-xl">
      <table className="min-w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({ children }: { children?: ReactNode }) {
  return (
    <th className="border-b border-surface-border px-3 py-2 font-medium text-muted">{children}</th>
  );
}

export function Td({
  children,
  className = '',
  colSpan,
}: {
  children: ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td
      className={`border-b border-surface-border/60 px-3 py-2 text-foreground ${className}`}
      colSpan={colSpan}
    >
      {children}
    </td>
  );
}
