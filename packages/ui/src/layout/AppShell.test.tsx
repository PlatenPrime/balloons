/** @vitest-environment happy-dom */

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppShell } from './AppShell.js';

const memory = new Map<string, string>();

beforeEach(() => {
  memory.clear();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
      removeItem: (key: string) => {
        memory.delete(key);
      },
      clear: () => memory.clear(),
    },
  });
});

afterEach(() => cleanup());

function renderShell() {
  const onLogout = vi.fn();
  render(
    <MemoryRouter initialEntries={['/sales']}>
      <Routes>
        <Route
          element={
            <AppShell
              productLabel="balloons / analytics"
              navItems={[
                { to: '/sales', label: 'Sales', group: 'Reports' },
                { to: '/stock', label: 'Stock', group: 'Reports' },
              ]}
              onLogout={onLogout}
            />
          }
        >
          <Route path="/sales" element={<div>Sales page</div>} />
          <Route path="/stock" element={<div>Stock page</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  return { onLogout };
}

describe('AppShell', () => {
  it('renders product label and sidebar nav links', () => {
    renderShell();
    expect(screen.getAllByText('balloons').length).toBeGreaterThan(0);
    expect(screen.getAllByText('analytics').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Sales' }).length).toBeGreaterThan(0);
    expect(screen.getByText('Sales page')).toBeTruthy();
    expect(screen.getAllByText('Reports').length).toBeGreaterThan(0);
  });

  it('opens mobile drawer from Menu button', async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(
      screen.getByRole('button', { name: 'Open navigation' }).getAttribute('aria-expanded'),
    ).toBe('true');
  });

  it('calls onLogout', async () => {
    const user = userEvent.setup();
    const { onLogout } = renderShell();
    await user.click(screen.getAllByRole('button', { name: 'Log out' })[0]!);
    expect(onLogout).toHaveBeenCalledOnce();
  });
});
