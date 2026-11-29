import type { ButtonHTMLAttributes, ComponentProps, MouseEvent } from 'react';
import { Button as HeroButton } from '@heroui/react';

type Variant = 'primary' | 'secondary' | 'danger';
type Size = 'sm' | 'md' | 'lg';
type HeroOnClick = NonNullable<ComponentProps<typeof HeroButton>['onClick']>;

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
  const handleClick: HeroOnClick | undefined = onClick
    ? (event) => {
        onClick(event as unknown as MouseEvent<HTMLButtonElement>);
      }
    : undefined;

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
      {...(handleClick ? { onClick: handleClick } : {})}
    >
      {children}
    </HeroButton>
  );
}
