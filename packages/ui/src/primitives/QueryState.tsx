import type { ReactNode } from 'react';
import { Button } from './Button.js';
import { ChartSkeleton, Skeleton, TableSkeleton } from './Skeleton.js';

export type QueryStateVariant = 'text' | 'skeleton' | 'chart' | 'table';

function StateBlock({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="bb-panel flex flex-col items-start gap-2 rounded-xl px-5 py-8">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="max-w-prose text-sm text-muted">{message}</p>
      {action}
    </div>
  );
}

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
      <StateBlock
        title="Couldn't load this"
        message={message}
        action={
          onRetry ? (
            <Button type="button" variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          ) : null
        }
      />
    );
  }
  if (isEmpty) {
    return <StateBlock title="Nothing to show" message={emptyMessage} />;
  }
  return <>{children}</>;
}
