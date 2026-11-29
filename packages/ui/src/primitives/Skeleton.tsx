export function Skeleton({
  className = '',
  lines = 1,
}: {
  className?: string;
  /** Number of stacked bars when used as a block placeholder. */
  lines?: number;
}) {
  if (lines <= 1) {
    return (
      <div
        className={`animate-pulse rounded-lg bg-surface-border/60 ${className || 'h-4 w-full'}`}
        aria-hidden
      />
    );
  }
  return (
    <div className={`space-y-2 ${className}`} aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={`animate-pulse rounded-lg bg-surface-border/60 h-4 ${
            i === lines - 1 ? 'w-[66%]' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}

export function ChartSkeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`bb-glass animate-pulse rounded-xl border border-surface-border ${className || 'h-64 w-full'}`}
      aria-hidden
    />
  );
}

export function TableSkeleton({
  rows = 5,
  cols = 4,
  className = '',
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-2">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className="h-8 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}
