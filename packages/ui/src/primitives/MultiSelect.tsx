import { ListBox, Select } from '@heroui/react';

export type MultiSelectOption = {
  value: string;
  label: string;
};

export function MultiSelect({
  options,
  value,
  onChange,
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
  if (options.length === 0) {
    return <p className="text-sm text-muted">{emptyLabel}</p>;
  }

  return (
    <Select
      {...(className ? { className } : {})}
      fullWidth
      variant="secondary"
      aria-label="Choose several"
      selectionMode="multiple"
      value={value}
      {...(disabled === undefined ? {} : { isDisabled: disabled })}
      placeholder="Select"
      onChange={(keys) => {
        const list = Array.isArray(keys) ? keys : keys == null ? [] : [keys];
        onChange(list.map((key) => String(key)));
      }}
    >
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox selectionMode="multiple">
          {options.map((option) => (
            <ListBox.Item key={option.value} id={option.value} textValue={option.label}>
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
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
    .map((part) => part.trim())
    .filter(Boolean);
}
