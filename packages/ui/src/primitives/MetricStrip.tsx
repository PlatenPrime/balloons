import type { ReactNode } from 'react';

export function Metric({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="bb-panel relative min-w-36 flex-1 overflow-hidden rounded-xl px-4 py-3 pl-5">
      <span
        className="absolute inset-y-3 left-0 w-0.5 rounded-full bg-accent dark:shadow-[0_0_12px_var(--accent)]"
        aria-hidden
      />
      <div className="text-[11px] font-medium tracking-[0.14em] text-muted uppercase">{label}</div>
      <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </div>
      {hint ? <div className="mt-0.5 text-xs text-muted">{hint}</div> : null}
    </div>
  );
}

export function MetricStrip({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`flex flex-wrap gap-3 ${className}`.trim()}>{children}</div>;
}
