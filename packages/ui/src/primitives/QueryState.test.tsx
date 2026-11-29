/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { QueryState } from './QueryState.js';

afterEach(() => cleanup());

describe('QueryState', () => {
  it('shows retry on error', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <QueryState isLoading={false} error={new Error('boom')} onRetry={onRetry}>
        <span>ok</span>
      </QueryState>,
    );
    expect(screen.getByText('boom')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('renders children when ready', () => {
    render(
      <QueryState isLoading={false} error={null}>
        <span>ready</span>
      </QueryState>,
    );
    expect(screen.getByText('ready')).toBeTruthy();
  });
});
