import { Skeleton as HeroSkeleton } from '@heroui/react';

export function Skeleton({
  className = '',
  lines = 1,
}: {
  className?: string;
  /** Number of stacked bars when used as a block placeholder. */
  lines?: number;
}) {
  if (lines <= 1) {
    return <HeroSkeleton className={className || 'h-4 w-full rounded-lg'} />;
  }
  return (
    <div className={`space-y-2 ${className}`} aria-hidden>
      {Array.from({ length: lines }, (_, index) => (
        <HeroSkeleton
          key={index}
          className={`h-4 rounded-lg ${index === lines - 1 ? 'w-[66%]' : 'w-full'}`}
        />
      ))}
    </div>
  );
}

export function ChartSkeleton({ className = '' }: { className?: string }) {
  return <HeroSkeleton className={`rounded-xl ${className || 'h-80 w-full'}`} />;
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
    <div className={`bb-panel space-y-2 rounded-xl p-3 ${className}`} aria-hidden>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex gap-2">
          {Array.from({ length: cols }, (_, col) => (
            <Skeleton key={col} className="h-8 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}
