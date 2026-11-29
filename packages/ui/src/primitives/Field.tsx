import type { ComponentProps, ReactNode, SelectHTMLAttributes } from 'react';
import { Children, isValidElement } from 'react';
import { Input, ListBox, Select, TextArea } from '@heroui/react';

type InputProps = ComponentProps<typeof Input>;
type TextAreaProps = ComponentProps<typeof TextArea>;

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="flex min-w-40 flex-1 flex-col gap-1.5 text-sm">
      <span className="text-xs font-medium tracking-wide text-muted">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function TextInput({
  className = '',
  disabled,
  ...props
}: InputProps & { disabled?: boolean }) {
  return (
    <Input
      {...props}
      fullWidth
      className={className}
      variant="secondary"
      {...(disabled === undefined ? {} : { isDisabled: disabled })}
    />
  );
}

const EMPTY_KEY = '__bb_empty__';

type SelectOption = { value: string; label: string };

function nodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode };
    return nodeText(props.children);
  }
  return '';
}

export function optionsFromNodes(children: ReactNode): SelectOption[] {
  const options: SelectOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const props = child.props as { value?: string | number; children?: ReactNode };
    if (!('value' in props) && child.type !== 'option') return;
    options.push({
      value: props.value == null ? '' : String(props.value),
      label: nodeText(props.children).trim() || String(props.value ?? ''),
    });
  });
  return options;
}

function optionKey(value: string): string {
  return value === '' ? EMPTY_KEY : value;
}

export function TextSelect({
  className = '',
  children,
  value,
  onChange,
  disabled,
  'aria-label': ariaLabel,
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const options = optionsFromNodes(children);
  const current = value == null ? '' : String(value);
  const selected = options.some((option) => option.value === current) ? optionKey(current) : null;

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
        <Select.Value />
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
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

export function TextTextarea({ className = '', ...props }: TextAreaProps) {
  return <TextArea {...props} fullWidth variant="secondary" className={`min-h-28 ${className}`} />;
}
