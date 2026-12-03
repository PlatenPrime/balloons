import { AppShell as UiAppShell } from '@balloons/ui';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.js';

const allNavItems = [
  { to: '/sales', label: 'Sales', group: 'Reports', accent: 'var(--chart-1)' },
  { to: '/stock', label: 'Stock', group: 'Reports', accent: 'var(--chart-2)' },
  { to: '/statistics', label: 'Statistics', group: 'Reports', accent: 'var(--chart-3)' },
  { to: '/comparison', label: 'Comparison', group: 'Compare', accent: 'var(--chart-5)' },
  { to: '/excel', label: 'Excel', group: 'Export', accent: 'var(--chart-4)', writeOnly: true },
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
      productLabel="balloons / analytics"
      navItems={navItems}
      {...(profile ? { user: profile } : {})}
      onLogout={() => {
        logout();
        void navigate('/login', { replace: true });
      }}
    />
  );
}
