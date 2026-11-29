import { AppShell as UiAppShell } from '@balloons/ui';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.js';

const navItems = [
  { to: '/konks', label: 'Konks', group: 'Catalog' },
  { to: '/prods', label: 'Prods', group: 'Catalog' },
  { to: '/skugrs', label: 'Skugrs', group: 'Catalog' },
  { to: '/skus', label: 'Skus', group: 'Catalog' },
  { to: '/slices', label: 'Slices', group: 'Monitor' },
  { to: '/jobs', label: 'Jobs', group: 'Monitor' },
  { to: '/pack-flips', label: 'Pack-flips', group: 'Corrections' },
  { to: '/band-spike', label: 'Band-spike', group: 'Corrections' },
  { to: '/stock-bands', label: 'Stock-bands', group: 'Corrections' },
];

export function AppShell() {
  const { logout } = useAuth();
  const navigate = useNavigate();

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
