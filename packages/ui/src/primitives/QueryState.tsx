import type { ReactNode } from 'react';
import { Button } from './Button.js';
import { ChartSkeleton, Skeleton, TableSkeleton } from './Skeleton.js';

export type QueryStateVariant = 'text' | 'skeleton' | 'chart' | 'table';

export function QueryState({
  isLoading,
  error,
  isEmpty,
  emptyMessage = 'No items',
  children,
  variant = 'text',
  onRetry,
}: {
  isLoading: boolean;
  error: Error | null | undefined;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: ReactNode;
  variant?: QueryStateVariant;
  onRetry?: () => void;
}) {
  if (isLoading) {
    if (variant === 'chart') return <ChartSkeleton />;
    if (variant === 'table') return <TableSkeleton />;
    if (variant === 'skeleton') return <Skeleton lines={4} />;
    return <p className="text-sm text-muted">Loading…</p>;
  }
  if (error) {
    const message = error instanceof Error ? error.message : String(error);
    return (
      <div className="space-y-2">
        <p className="text-sm text-danger">{message}</p>
        {onRetry ? (
          <Button type="button" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    );
  }
  if (isEmpty) return <p className="text-sm text-muted">{emptyMessage}</p>;
  return <>{children}</>;
}
