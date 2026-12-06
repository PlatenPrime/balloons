import { ListBox, Select } from '@heroui/react';
import type { SelectHTMLAttributes } from 'react';

const EMPTY_KEY = '__bb_empty__';

export type EntitySelectOption = {
  value: string;
  label: string;
  imageUrl?: string;
};

function optionKey(value: string): string {
  return value === '' ? EMPTY_KEY : value;
}

function Thumb({ label, imageUrl }: { label: string; imageUrl?: string }) {
  if (imageUrl) {
    return (
      <span className="bb-entity-thumb h-6 w-6">
        <img src={imageUrl} alt="" />
      </span>
    );
  }
  return (
    <span className="bb-entity-thumb h-6 w-6 text-[10px] font-medium text-muted" aria-hidden>
      {label.slice(0, 1).toUpperCase() || '?'}
    </span>
  );
}

export function EntitySelect({
  className = '',
  options,
  value,
  onChange,
  disabled,
  'aria-label': ariaLabel,
}: {
  className?: string;
  options: EntitySelectOption[];
  value?: string;
  onChange?: SelectHTMLAttributes<HTMLSelectElement>['onChange'];
  disabled?: boolean;
  'aria-label'?: string;
}) {
  const current = value == null ? '' : String(value);
  const selected = options.some((option) => option.value === current) ? optionKey(current) : null;
  const selectedOption = options.find((option) => option.value === current);

  if (options.length === 0) {
    return <p className="text-sm text-muted">No options</p>;
  }

  return (
    <Select
      {...(className ? { className } : {})}
      fullWidth
      variant="secondary"
      aria-label={ariaLabel ?? 'Choose'}
      {...(selected ? { selectedKey: selected } : {})}
      {...(disabled === undefined ? {} : { isDisabled: disabled })}
      onSelectionChange={(key) => {
        const raw = key == null ? '' : String(key);
        const next = raw === EMPTY_KEY ? '' : raw;
        onChange?.({ target: { value: next } } as Parameters<
          NonNullable<SelectHTMLAttributes<HTMLSelectElement>['onChange']>
        >[0]);
      }}
    >
      <Select.Trigger>
        {selectedOption ? (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {selectedOption.value !== '' ? (
              <Thumb
                label={selectedOption.label}
                {...(selectedOption.imageUrl ? { imageUrl: selectedOption.imageUrl } : {})}
              />
            ) : null}
            <span className="truncate">{selectedOption.label}</span>
          </span>
        ) : (
          <span className="flex-1 truncate text-muted">Select…</span>
        )}
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((option) => (
            <ListBox.Item
              key={optionKey(option.value)}
              id={optionKey(option.value)}
              textValue={option.label}
            >
              <span className="flex min-w-0 items-center gap-2">
                {option.value !== '' ? (
                  <Thumb
                    label={option.label}
                    {...(option.imageUrl ? { imageUrl: option.imageUrl } : {})}
                  />
                ) : null}
                <span className="truncate">{option.label}</span>
              </span>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
