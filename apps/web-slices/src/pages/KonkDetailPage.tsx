import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { ClientIngestPanel } from '../features/ingest/ClientIngestPanel.js';
import { PageHeader, QueryState } from '@balloons/ui';

export function KonkDetailPage() {
  const { name = '' } = useParams();
  const konkQuery = useQuery({
    queryKey: ['catalog', 'konks', name],
    queryFn: () => api.getKonk(name),
    enabled: Boolean(name),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={konkQuery.data?.title ?? name}
        description={`Konk detail · ${name}`}
        actions={
          <Link className="text-sm text-accent underline" to="/konks">
            ← Konks
          </Link>
        }
      />

      <QueryState isLoading={konkQuery.isLoading} error={konkQuery.error}>
        {konkQuery.data ? (
          <dl className="grid gap-2 bb-glass rounded-xl p-4 text-sm md:grid-cols-2">
            <div>
              <dt className="text-muted">Name</dt>
              <dd className="font-mono text-foreground">{konkQuery.data.name}</dd>
            </div>
            <div>
              <dt className="text-muted">URL</dt>
              <dd className="font-mono text-xs text-foreground">{konkQuery.data.url || '—'}</dd>
            </div>
            <div>
              <dt className="text-muted">Recount days</dt>
              <dd className="font-mono text-xs text-foreground">
                {konkQuery.data.recountDays.length ? konkQuery.data.recountDays.join(', ') : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Image</dt>
              <dd className="font-mono text-xs text-foreground">
                {konkQuery.data.imageUrl || '—'}
              </dd>
            </div>
          </dl>
        ) : null}
      </QueryState>

      {name ? <ClientIngestPanel konkName={name} /> : null}
    </div>
  );
}
