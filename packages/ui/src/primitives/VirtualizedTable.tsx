import { useVirtualizer } from '@tanstack/react-virtual';
import { type CSSProperties, type ReactNode, useRef } from 'react';

export type VirtualizedColumn<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  /** CSS grid fraction, default `1fr`. */
  width?: string;
  numeric?: boolean;
  className?: string;
};

export type VirtualizedTableProps<T> = {
  rows: T[];
  columns: Array<VirtualizedColumn<T>>;
  getRowKey: (row: T, index: number) => string;
  estimateSize?: number;
  overscan?: number;
  maxHeightClassName?: string;
  label?: string;
  emptyMessage?: string;
  onRowClick?: (row: T, index: number) => void;
  rowClassName?: (row: T, index: number) => string | undefined;
};

export function VirtualizedTable<T>({
  rows,
  columns,
  getRowKey,
  estimateSize = 44,
  overscan = 8,
  maxHeightClassName = 'max-h-[70vh]',
  label = 'Data',
  emptyMessage = 'No rows',
  onRowClick,
  rowClassName,
}: VirtualizedTableProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimateSize,
    overscan,
    // happy-dom / first paint often report 0×0 until layout; seed a viewport.
    initialRect: { width: 1024, height: 560 },
  });

  const template = columns.map((c) => c.width ?? '1fr').join(' ');
  const gridStyle: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: template,
    alignItems: 'center',
  };

  if (rows.length === 0) {
    return (
      <div
        className={`bb-panel overflow-hidden rounded-xl ${maxHeightClassName}`}
        aria-label={label}
      >
        <div className="px-3 py-6 text-sm text-muted">{emptyMessage}</div>
      </div>
    );
  }

  return (
    <div className={`bb-panel overflow-hidden rounded-xl ${maxHeightClassName}`} aria-label={label}>
      <div
        className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)] px-0 text-xs font-medium tracking-wide text-muted uppercase"
        style={gridStyle}
        role="row"
      >
        {columns.map((col) => (
          <div
            key={col.id}
            className={[
              'px-3 py-2.5',
              col.numeric ? 'text-right font-mono tabular-nums' : '',
              col.className ?? '',
            ].join(' ')}
            role="columnheader"
          >
            {col.header}
          </div>
        ))}
      </div>
      <div
        ref={parentRef}
        className="overflow-auto"
        style={{ maxHeight: 'inherit', height: '70vh' }}
      >
        <div
          style={{ height: `${virtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}
          role="rowgroup"
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index]!;
            const extra = rowClassName?.(row, virtualRow.index);
            return (
              <div
                key={getRowKey(row, virtualRow.index)}
                role="row"
                data-index={virtualRow.index}
                className={[
                  'absolute right-0 left-0 border-b border-[var(--border)] text-sm text-foreground',
                  onRowClick ? 'cursor-pointer hover:bg-accent/5' : 'hover:bg-foreground/5',
                  extra ?? '',
                ].join(' ')}
                style={{
                  ...gridStyle,
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                onClick={onRowClick ? () => onRowClick(row, virtualRow.index) : undefined}
              >
                {columns.map((col) => (
                  <div
                    key={col.id}
                    className={[
                      'truncate px-3 py-2.5',
                      col.numeric ? 'text-right font-mono tabular-nums' : '',
                      col.className ?? '',
                    ].join(' ')}
                    role="cell"
                  >
                    {col.cell(row, virtualRow.index)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
