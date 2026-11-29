import { AppShell as UiAppShell } from '@balloons/ui';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.js';

const navItems = [
  { to: '/health', label: 'Health' },
  { to: '/konks', label: 'Konks' },
  { to: '/prods', label: 'Prods' },
  { to: '/skugrs', label: 'Skugrs' },
  { to: '/skus', label: 'Skus' },
  { to: '/slices', label: 'Slices' },
  { to: '/jobs', label: 'Jobs' },
  { to: '/pack-flips', label: 'Pack-flips' },
  { to: '/band-spike', label: 'Band-spike' },
  { to: '/stock-bands', label: 'Stock-bands' },
];

export function AppShell() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <UiAppShell
      productLabel="balloons / slices"
      navItems={navItems}
      onLogout={() => {
        logout();
        void navigate('/login', { replace: true });
      }}
    />
  );
}
