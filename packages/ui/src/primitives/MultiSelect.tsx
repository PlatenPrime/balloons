import type { ChangeEvent } from 'react';

export type MultiSelectOption = {
  value: string;
  label: string;
};

export function MultiSelect({
  options,
  value,
  onChange,
  size = 6,
  disabled,
  className = '',
  emptyLabel = 'No options',
}: {
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  size?: number;
  disabled?: boolean;
  className?: string;
  emptyLabel?: string;
}) {
  function handleChange(e: ChangeEvent<HTMLSelectElement>) {
    const next = Array.from(e.target.selectedOptions, (o) => o.value);
    onChange(next);
  }

  if (options.length === 0) {
    return <p className="text-sm text-muted">{emptyLabel}</p>;
  }

  return (
    <select
      multiple
      size={Math.min(size, Math.max(options.length, 2))}
      disabled={disabled}
      value={value}
      onChange={handleChange}
      className={[
        'bb-glass-solid w-full rounded-lg border border-surface-border bg-surface-solid px-3 py-2 text-sm text-foreground outline-none transition-shadow focus:ring-2 focus:ring-accent/40',
        className,
      ].join(' ')}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

/** Wire helpers — comma-separated query params without exposing CSV to the operator. */
export function joinMultiValue(values: string[]): string {
  return values.filter(Boolean).join(',');
}

export function splitMultiValue(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
