import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { PageHeader, QueryState, Badge } from '@balloons/ui';

export function SkuDetailPage() {
  const { id = '' } = useParams();
  const query = useQuery({
    queryKey: ['catalog', 'skus', id],
    queryFn: () => api.getSku(id),
    enabled: Boolean(id),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={query.data?.title ?? id}
        description="SKU detail"
        actions={
          <Link className="text-sm text-accent underline" to="/skus">
            ← Skus
          </Link>
        }
      />
      <QueryState isLoading={query.isLoading} error={query.error}>
        {query.data ? (
          <dl className="grid gap-2 bb-glass rounded-xl p-4 text-sm md:grid-cols-2">
            <div>
              <dt className="text-muted">Id</dt>
              <dd className="font-mono text-xs">{query.data.id}</dd>
            </div>
            <div>
              <dt className="text-muted">Invalid</dt>
              <dd>
                <Badge tone={query.data.isInvalid ? 'red' : 'green'}>
                  {String(query.data.isInvalid)}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-muted">Konk</dt>
              <dd className="font-mono text-xs">{query.data.konkName}</dd>
            </div>
            <div>
              <dt className="text-muted">Prod</dt>
              <dd className="font-mono text-xs">{query.data.prodName}</dd>
            </div>
            <div>
              <dt className="text-muted">Product id</dt>
              <dd className="font-mono text-xs">{query.data.productId}</dd>
            </div>
            <div>
              <dt className="text-muted">Artikul</dt>
              <dd className="font-mono text-xs">{query.data.artikul || '—'}</dd>
            </div>
            <div className="md:col-span-2">
              <dt className="text-muted">URL</dt>
              <dd className="font-mono text-xs">{query.data.url || '—'}</dd>
            </div>
          </dl>
        ) : null}
      </QueryState>
    </div>
  );
}
