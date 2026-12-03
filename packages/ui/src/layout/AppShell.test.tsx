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

function renderShell(
  navItems: Array<{ to: string; label: string; group?: string; accent?: string }> = [
    { to: '/sales', label: 'Sales', group: 'Reports' },
    { to: '/stock', label: 'Stock', group: 'Reports' },
  ],
) {
  const onLogout = vi.fn();
  render(
    <MemoryRouter initialEntries={['/sales']}>
      <Routes>
        <Route
          element={
            <AppShell productLabel="balloons / analytics" navItems={navItems} onLogout={onLogout} />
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

  it('shows the signed-in name and avatar', () => {
    render(
      <MemoryRouter initialEntries={['/sales']}>
        <Routes>
          <Route
            element={
              <AppShell
                productLabel="balloons / analytics"
                navItems={[{ to: '/sales', label: 'Sales' }]}
                onLogout={() => {}}
                user={{ displayName: 'Ivan Marchenko', avatarUrl: 'https://cdn.example/a.png' }}
              />
            }
          >
            <Route path="/sales" element={<div>Sales page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getAllByText('Ivan Marchenko').length).toBeGreaterThan(0);
    expect(document.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example/a.png');
  });

  it('falls back to initials when there is no avatar', () => {
    render(
      <MemoryRouter initialEntries={['/sales']}>
        <Routes>
          <Route
            element={
              <AppShell
                productLabel="balloons / analytics"
                navItems={[{ to: '/sales', label: 'Sales' }]}
                onLogout={() => {}}
                user={{ displayName: 'Ivan Marchenko', avatarUrl: null }}
              />
            }
          >
            <Route path="/sales" element={<div>Sales page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getAllByText('IM').length).toBeGreaterThan(0);
    expect(document.querySelector('img')).toBeNull();
  });

  it('calls onLogout', async () => {
    const user = userEvent.setup();
    const { onLogout } = renderShell();
    await user.click(screen.getAllByRole('button', { name: 'Log out' })[0]!);
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it('applies per-item accent on the active nav link', () => {
    renderShell([
      { to: '/sales', label: 'Sales', group: 'Reports', accent: 'var(--chart-1)' },
      { to: '/stock', label: 'Stock', group: 'Reports', accent: 'var(--chart-2)' },
    ]);
    const sales = screen.getAllByRole('link', { name: 'Sales' })[0]!;
    expect(sales.style.getPropertyValue('--nav-accent')).toBe('var(--chart-1)');
    expect(sales.className).toContain('text-[var(--nav-accent)]');
  });
});
