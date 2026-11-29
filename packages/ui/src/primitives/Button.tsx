import type { ButtonHTMLAttributes } from 'react';
import { Button as HeroButton } from '@heroui/react';

type Variant = 'primary' | 'secondary' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const heroVariant = {
  primary: 'primary',
  secondary: 'secondary',
  danger: 'danger',
} as const;

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  type = 'button',
  disabled,
  onClick,
  children,
  slot,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  slot?: string;
}) {
  return (
    <HeroButton
      variant={heroVariant[variant]}
      size={size}
      {...(className ? { className } : {})}
      fullWidth={className?.includes('w-full') ?? false}
      {...(disabled === undefined ? {} : { isDisabled: disabled })}
      type={type === 'submit' || type === 'reset' ? type : 'button'}
      {...(slot ? { slot } : {})}
      {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
      {...(ariaExpanded === undefined ? {} : { 'aria-expanded': ariaExpanded })}
      {...(onClick ? { onClick } : {})}
    >
      {children}
    </HeroButton>
  );
}
