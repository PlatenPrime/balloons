/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Tabs } from './Tabs.js';

afterEach(() => cleanup());

describe('Tabs', () => {
  it('marks active tab and fires onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Tabs
        items={[
          { id: 'konks', label: 'Konks' },
          { id: 'skus', label: 'SKUs' },
        ]}
        value="konks"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('tab', { name: 'Konks' }).getAttribute('aria-selected')).toBe('true');
    await user.click(screen.getByRole('tab', { name: 'SKUs' }));
    expect(onChange).toHaveBeenCalledWith('skus');
  });
});
