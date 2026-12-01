import { AppShell as UiAppShell } from '@balloons/ui';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.js';

const allNavItems = [
  { to: '/konks', label: 'Konks', group: 'Catalog' },
  { to: '/prods', label: 'Prods', group: 'Catalog' },
  { to: '/skugrs', label: 'Skugrs', group: 'Catalog' },
  { to: '/skus', label: 'Skus', group: 'Catalog' },
  { to: '/slices', label: 'Slices', group: 'Monitor' },
  { to: '/jobs', label: 'Jobs', group: 'Monitor' },
  { to: '/pack-flips', label: 'Pack-flips', group: 'Corrections', writeOnly: true },
  { to: '/band-spike', label: 'Band-spike', group: 'Corrections', writeOnly: true },
  { to: '/stock-bands', label: 'Stock-bands', group: 'Corrections', writeOnly: true },
] as const;

export function AppShell() {
  const { logout, canWrite } = useAuth();
  const navigate = useNavigate();

  const navItems = useMemo(
    () =>
      allNavItems
        .filter((item) => canWrite || !('writeOnly' in item && item.writeOnly))
        .map(({ to, label, group }) => ({ to, label, group })),
    [canWrite],
  );

  return (
    <UiAppShell
      productLabel="balloons / slices"
      navItems={navItems}
      footerItem={{ to: '/health', label: 'Status' }}
      onLogout={() => {
        logout();
        void navigate('/login', { replace: true });
      }}
    />
  );
}
