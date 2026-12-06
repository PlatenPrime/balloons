/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { PasswordInput } from './PasswordInput.js';

afterEach(() => cleanup());

describe('PasswordInput', () => {
  it('toggles input type and aria-label on eye click', async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" defaultValue="secret" />);

    const input = screen.getByLabelText('Password');
    expect(input.getAttribute('type')).toBe('password');

    const show = screen.getByRole('button', { name: 'Show password' });
    await user.click(show);

    expect(input.getAttribute('type')).toBe('text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input.getAttribute('type')).toBe('password');
    expect(screen.getByRole('button', { name: 'Show password' })).toBeTruthy();
  });
});
