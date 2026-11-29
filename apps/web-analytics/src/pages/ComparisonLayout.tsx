import { Tabs } from '@balloons/ui';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

const TAB_ITEMS = [
  { id: 'konks', label: 'Konks' },
  { id: 'skus', label: 'SKUs' },
];

export function ComparisonLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const active = location.pathname.includes('/comparison/skus') ? 'skus' : 'konks';

  return (
    <div className="space-y-4">
      <Tabs
        items={TAB_ITEMS}
        value={active}
        onChange={(id) => {
          void navigate(id === 'skus' ? '/comparison/skus' : '/comparison/konks');
        }}
      />
      <Outlet />
    </div>
  );
}
