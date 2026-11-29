/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from './Button.js';
import { Banner } from './Banner.js';

afterEach(() => cleanup());

describe('Button', () => {
  it('renders primary variant and fires click', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button variant="primary" onClick={onClick}>
        Save
      </Button>,
    );
    const btn = screen.getByRole('button', { name: 'Save' });
    expect(btn.className).toContain('button--primary');
    await user.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('forwards a real mouse event to onClick', async () => {
    const user = userEvent.setup();
    let currentTarget: EventTarget | null = null;
    let hasPreventDefault = false;
    const onClick = vi.fn(
      (event: { currentTarget: EventTarget | null; preventDefault?: () => void }) => {
        currentTarget = event.currentTarget;
        hasPreventDefault = typeof event.preventDefault === 'function';
      },
    );
    render(<Button onClick={onClick}>Save</Button>);
    const btn = screen.getByRole('button', { name: 'Save' });
    await user.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
    expect(currentTarget).toBe(btn);
    expect(hasPreventDefault).toBe(true);
  });
});

describe('Banner', () => {
  it('applies tone class', () => {
    render(<Banner tone="error">Failed</Banner>);
    expect(screen.getByText('Failed').className).toContain('bg-danger/10');
  });
});
