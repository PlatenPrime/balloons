import { useQuery } from '@tanstack/react-query';
import { api, apiBaseUrl } from '../api/client.js';

export function HealthPage() {
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: () => api.health(),
  });
  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => api.me(),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Health</h1>
        <p className="text-sm text-muted">API base: {apiBaseUrl}</p>
      </div>

      <section className="bb-glass rounded-xl p-4">
        <h2 className="text-sm font-medium text-foreground">GET /health</h2>
        {healthQuery.isLoading ? <p className="mt-2 text-sm text-muted">Loading…</p> : null}
        {healthQuery.isError ? (
          <p className="mt-2 text-sm text-danger">{(healthQuery.error as Error).message}</p>
        ) : null}
        {healthQuery.data ? (
          <pre className="mt-2 overflow-x-auto text-sm text-foreground">
            {JSON.stringify(healthQuery.data, null, 2)}
          </pre>
        ) : null}
      </section>

      <section className="bb-glass rounded-xl p-4">
        <h2 className="text-sm font-medium text-foreground">GET /auth/me</h2>
        {meQuery.isLoading ? <p className="mt-2 text-sm text-muted">Loading…</p> : null}
        {meQuery.isError ? (
          <p className="mt-2 text-sm text-danger">{(meQuery.error as Error).message}</p>
        ) : null}
        {meQuery.data ? (
          <pre className="mt-2 overflow-x-auto text-sm text-foreground">
            {JSON.stringify(meQuery.data, null, 2)}
          </pre>
        ) : null}
      </section>
    </div>
  );
}
