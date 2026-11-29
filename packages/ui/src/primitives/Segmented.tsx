import { Button } from './Button.js';

export function Segmented({
  options,
  onSelect,
}: {
  options: Array<{ id: string; label: string }>;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-1">
      {options.map((option) => (
        <Button key={option.id} size="sm" variant="secondary" onClick={() => onSelect(option.id)}>
          {option.label}
        </Button>
      ))}
    </div>
  );
}
