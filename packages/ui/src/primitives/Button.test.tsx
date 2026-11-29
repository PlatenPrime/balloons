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
    expect(btn.className).toContain('bg-accent');
    await user.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('Banner', () => {
  it('applies tone class', () => {
    render(<Banner tone="error">Failed</Banner>);
    expect(screen.getByText('Failed').className).toContain('bg-danger/10');
  });
});
