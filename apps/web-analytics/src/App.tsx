import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Skeleton } from '@balloons/ui';
import { AppShell } from './layout/AppShell.js';
import { ProtectedRoute } from './layout/ProtectedRoute.js';
import { LoginPage } from './pages/LoginPage.js';

const SalesPage = lazy(() =>
  import('./pages/SalesPage.js').then((m) => ({ default: m.SalesPage })),
);
const StockPage = lazy(() =>
  import('./pages/StockPage.js').then((m) => ({ default: m.StockPage })),
);
const StatisticsPage = lazy(() =>
  import('./pages/StatisticsPage.js').then((m) => ({ default: m.StatisticsPage })),
);
const StatisticsProdPage = lazy(() =>
  import('./pages/StatisticsProdPage.js').then((m) => ({ default: m.StatisticsProdPage })),
);
const StatisticsSkugrPage = lazy(() =>
  import('./pages/StatisticsSkugrPage.js').then((m) => ({ default: m.StatisticsSkugrPage })),
);
const ComparisonLayout = lazy(() =>
  import('./pages/ComparisonLayout.js').then((m) => ({ default: m.ComparisonLayout })),
);
const ComparisonKonksPage = lazy(() =>
  import('./pages/ComparisonKonksPage.js').then((m) => ({ default: m.ComparisonKonksPage })),
);
const ComparisonSkusPage = lazy(() =>
  import('./pages/ComparisonSkusPage.js').then((m) => ({ default: m.ComparisonSkusPage })),
);
const ExcelPage = lazy(() =>
  import('./pages/ExcelPage.js').then((m) => ({ default: m.ExcelPage })),
);
const SkuByDatePage = lazy(() =>
  import('./pages/SkuByDatePage.js').then((m) => ({ default: m.SkuByDatePage })),
);
const SkuRangePage = lazy(() =>
  import('./pages/SkuRangePage.js').then((m) => ({ default: m.SkuRangePage })),
);

function RouteFallback() {
  return <Skeleton lines={5} className="max-w-xl" />;
}

export function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/sales" replace />} />
            <Route path="sales" element={<SalesPage />} />
            <Route path="stock" element={<StockPage />} />
            <Route path="statistics" element={<StatisticsPage />} />
            <Route path="statistics/prod" element={<StatisticsProdPage />} />
            <Route path="statistics/skugr" element={<StatisticsSkugrPage />} />
            <Route path="sku" element={<SkuByDatePage />} />
            <Route path="sku/range" element={<SkuRangePage />} />
            <Route path="comparison" element={<ComparisonLayout />}>
              <Route index element={<Navigate to="konks" replace />} />
              <Route path="konks" element={<ComparisonKonksPage />} />
              <Route path="skus" element={<ComparisonSkusPage />} />
            </Route>
            <Route path="excel" element={<ExcelPage />} />
            <Route path="*" element={<Navigate to="/sales" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
