import { Eye, EyeSlash } from '@gravity-ui/icons';
import { Button, InputGroup } from '@heroui/react';
import type { ComponentProps } from 'react';
import { useState } from 'react';

type PasswordInputProps = Omit<ComponentProps<typeof InputGroup.Input>, 'type'> & {
  disabled?: boolean;
};

export function PasswordInput({ className = '', disabled, ...props }: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <InputGroup fullWidth variant="secondary">
      <InputGroup.Input
        {...props}
        className={className}
        type={isVisible ? 'text' : 'password'}
        {...(disabled === undefined ? {} : { disabled })}
      />
      <InputGroup.Suffix className="pe-0">
        <Button
          isIconOnly
          type="button"
          size="sm"
          variant="ghost"
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          {...(disabled === undefined ? {} : { isDisabled: disabled })}
          onPress={() => setIsVisible((prev) => !prev)}
        >
          {isVisible ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
        </Button>
      </InputGroup.Suffix>
    </InputGroup>
  );
}
