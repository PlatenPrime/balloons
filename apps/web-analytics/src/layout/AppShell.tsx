import { AppShell as UiAppShell } from '@balloons/ui';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.js';

const navItems = [
  { to: '/sales', label: 'Sales' },
  { to: '/stock', label: 'Stock' },
  { to: '/statistics', label: 'Statistics' },
  { to: '/comparison/konks', label: 'Comparison' },
  { to: '/excel', label: 'Excel' },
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
