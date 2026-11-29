import { AppShell as UiAppShell } from '@balloons/ui';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.js';

const navItems = [
  { to: '/sales', label: 'Sales', group: 'Reports' },
  { to: '/stock', label: 'Stock', group: 'Reports' },
  { to: '/statistics', label: 'Statistics', group: 'Reports' },
  { to: '/comparison', label: 'Comparison', group: 'Compare' },
  { to: '/excel', label: 'Excel', group: 'Export' },
];

export function AppShell() {
  const { logout } = useAuth();
  const navigate = useNavigate();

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
