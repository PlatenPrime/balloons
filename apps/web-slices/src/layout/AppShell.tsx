import { AppShell as UiAppShell } from '@balloons/ui';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.js';

const allNavItems = [
  { to: '/konks', label: 'Konks', group: 'Catalog', accent: 'var(--chart-1)' },
  { to: '/prods', label: 'Prods', group: 'Catalog', accent: 'var(--chart-2)' },
  { to: '/skugrs', label: 'Skugrs', group: 'Catalog', accent: 'var(--chart-3)' },
  { to: '/skus', label: 'Skus', group: 'Catalog', accent: 'var(--chart-6)' },
  { to: '/slices', label: 'Slices', group: 'Monitor', accent: 'var(--accent)' },
  { to: '/jobs', label: 'Jobs', group: 'Monitor', accent: 'var(--info)' },
  {
    to: '/pack-flips',
    label: 'Pack-flips',
    group: 'Corrections',
    accent: 'var(--chart-4)',
    writeOnly: true,
  },
  {
    to: '/band-spike',
    label: 'Band-spike',
    group: 'Corrections',
    accent: 'var(--chart-5)',
    writeOnly: true,
  },
  {
    to: '/stock-bands',
    label: 'Stock-bands',
    group: 'Corrections',
    accent: 'var(--chart-7)',
    writeOnly: true,
  },
] as const;

export function AppShell() {
  const { logout, canWrite, profile } = useAuth();
  const navigate = useNavigate();

  const navItems = useMemo(
    () =>
      allNavItems
        .filter((item) => canWrite || !('writeOnly' in item && item.writeOnly))
        .map(({ to, label, group, accent }) => ({ to, label, group, accent })),
    [canWrite],
  );

  return (
    <UiAppShell
      productLabel="balloons / slices"
      navItems={navItems}
      footerItem={{ to: '/health', label: 'Status' }}
      {...(profile ? { user: profile } : {})}
      onLogout={() => {
        logout();
        void navigate('/login', { replace: true });
      }}
    />
  );
}
