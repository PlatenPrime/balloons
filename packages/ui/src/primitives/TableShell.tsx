import type { ReactNode } from 'react';

export function TableShell({ children, label = 'Data' }: { children: ReactNode; label?: string }) {
  return (
    <div className="bb-panel max-h-[70vh] overflow-auto rounded-xl">
      <table className="bb-table min-w-full text-left text-sm" aria-label={label}>
        {children}
      </table>
    </div>
  );
}

export function Th({ children }: { children?: ReactNode }) {
  return (
    <th className="border-b border-[var(--border)] px-3 py-2.5 text-xs font-medium tracking-wide text-muted uppercase">
      {children}
    </th>
  );
}

export function Td({
  children,
  className = '',
  colSpan,
  numeric = false,
}: {
  children: ReactNode;
  className?: string;
  colSpan?: number;
  numeric?: boolean;
}) {
  return (
    <td
      className={[
        'border-b border-[var(--border)] px-3 py-2.5 text-foreground',
        numeric ? 'text-right font-mono tabular-nums' : '',
        className,
      ].join(' ')}
      colSpan={colSpan}
    >
      {children}
    </td>
  );
}
