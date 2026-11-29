import { useQuery } from '@tanstack/react-query';
import { Metric, MetricStrip, PageHeader, QueryState } from '@balloons/ui';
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
      <PageHeader
        title="Status"
        description="Whether the API answers and which operator is signed in."
        crumbs={[{ label: 'Status' }]}
      />

      <QueryState
        isLoading={healthQuery.isLoading || meQuery.isLoading}
        error={healthQuery.error ?? meQuery.error}
        variant="skeleton"
        onRetry={() => {
          void healthQuery.refetch();
          void meQuery.refetch();
        }}
      >
        <MetricStrip>
          <Metric label="API" value={healthQuery.data?.ok ? 'Reachable' : 'Unknown'} />
          <Metric label="Signed in" value={meQuery.data?.username ?? '—'} />
          <Metric label="Base URL" value={apiBaseUrl} />
        </MetricStrip>
      </QueryState>
    </div>
  );
}
