import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from './layout/AppShell.js';
import { ProtectedRoute } from './layout/ProtectedRoute.js';
import { LoginPage } from './pages/LoginPage.js';

const HealthPage = lazy(() =>
  import('./pages/HealthPage.js').then((m) => ({ default: m.HealthPage })),
);
const KonksPage = lazy(() =>
  import('./pages/KonksPage.js').then((m) => ({ default: m.KonksPage })),
);
const KonkDetailPage = lazy(() =>
  import('./pages/KonkDetailPage.js').then((m) => ({ default: m.KonkDetailPage })),
);
const ProdsPage = lazy(() =>
  import('./pages/ProdsPage.js').then((m) => ({ default: m.ProdsPage })),
);
const ProdDetailPage = lazy(() =>
  import('./pages/ProdDetailPage.js').then((m) => ({ default: m.ProdDetailPage })),
);
const SkugrsPage = lazy(() =>
  import('./pages/SkugrsPage.js').then((m) => ({ default: m.SkugrsPage })),
);
const SkugrDetailPage = lazy(() =>
  import('./pages/SkugrDetailPage.js').then((m) => ({ default: m.SkugrDetailPage })),
);
const SkusPage = lazy(() => import('./pages/SkusPage.js').then((m) => ({ default: m.SkusPage })));
const SkuDetailPage = lazy(() =>
  import('./pages/SkuDetailPage.js').then((m) => ({ default: m.SkuDetailPage })),
);
const SlicesPage = lazy(() =>
  import('./pages/SlicesPage.js').then((m) => ({ default: m.SlicesPage })),
);
const JobsPage = lazy(() => import('./pages/JobsPage.js').then((m) => ({ default: m.JobsPage })));
const PackFlipsPage = lazy(() =>
  import('./pages/PackFlipsPage.js').then((m) => ({ default: m.PackFlipsPage })),
);
const BandSpikePage = lazy(() =>
  import('./pages/BandSpikePage.js').then((m) => ({ default: m.BandSpikePage })),
);
const StockBandsPage = lazy(() =>
  import('./pages/StockBandsPage.js').then((m) => ({ default: m.StockBandsPage })),
);
const StockBandDetailPage = lazy(() =>
  import('./pages/StockBandDetailPage.js').then((m) => ({ default: m.StockBandDetailPage })),
);

function RouteFallback() {
  return <p className="text-sm text-muted">Loading…</p>;
}

export function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/konks" replace />} />
            <Route path="/health" element={<HealthPage />} />
            <Route path="/konks" element={<KonksPage />} />
            <Route path="/konks/:name" element={<KonkDetailPage />} />
            <Route path="/prods" element={<ProdsPage />} />
            <Route path="/prods/:name" element={<ProdDetailPage />} />
            <Route path="/skugrs" element={<SkugrsPage />} />
            <Route path="/skugrs/:id" element={<SkugrDetailPage />} />
            <Route path="/skus" element={<SkusPage />} />
            <Route path="/skus/:id" element={<SkuDetailPage />} />
            <Route path="/slices" element={<SlicesPage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/pack-flips" element={<PackFlipsPage />} />
            <Route path="/band-spike" element={<BandSpikePage />} />
            <Route path="/stock-bands" element={<StockBandsPage />} />
            <Route path="/stock-bands/:id" element={<StockBandDetailPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/konks" replace />} />
      </Routes>
    </Suspense>
  );
}
