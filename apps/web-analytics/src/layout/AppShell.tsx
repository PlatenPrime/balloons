import { AppShell as UiAppShell } from '@balloons/ui';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.js';

const allNavItems = [
  { to: '/sales', label: 'Sales', group: 'Reports' },
  { to: '/stock', label: 'Stock', group: 'Reports' },
  { to: '/statistics', label: 'Statistics', group: 'Reports' },
  { to: '/comparison', label: 'Comparison', group: 'Compare' },
  { to: '/excel', label: 'Excel', group: 'Export', writeOnly: true },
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
      productLabel="balloons / analytics"
      navItems={navItems}
      onLogout={() => {
        logout();
        void navigate('/login', { replace: true });
      }}
    />
  );
}
