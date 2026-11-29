import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger';

const variantClass: Record<Variant, string> = {
  primary:
    'border-transparent bg-accent text-accent-foreground hover:opacity-90 shadow-[0_0_0_1px_color-mix(in_oklch,var(--accent)_40%,transparent)]',
  secondary: 'bb-glass border-surface-border text-foreground hover:bg-accent/10',
  danger: 'border-transparent bg-danger text-danger-foreground hover:opacity-90',
};

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={[
        'inline-flex items-center justify-center rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60',
        variantClass[variant],
        className,
      ].join(' ')}
      {...props}
    />
  );
}
