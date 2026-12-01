import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { ProdNameSelect } from '../components/ProdNameSelect.js';
import { formatApiError } from '../lib/apiError.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  Field,
  FormDrawer,
  TextInput,
  TextSelect,
  VirtualizedTable,
} from '@balloons/ui';
import {
  parseCatalogListSearch,
  patchCatalogListSearch,
  writeCatalogListSearch,
} from '../lib/urlSearch.js';

export function SkusPage() {
  const { canWrite } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseCatalogListSearch(searchParams);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [konkName, setKonkName] = useState('');
  const [prodName, setProdName] = useState('');
  const [productId, setProductId] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setCreateOpen] = useState(false);

  const listQuery = useQuery({
    queryKey: ['catalog', 'skus', filters],
    queryFn: () =>
      api.listSkus({
        ...(filters.konkName ? { konkName: filters.konkName } : {}),
        ...(filters.isInvalid !== undefined ? { isInvalid: filters.isInvalid } : {}),
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.seedSku({
        konkName,
        prodName,
        productId,
        title,
      }),
    onSuccess: async () => {
      setError(null);
      setTitle('');
      setProductId('');
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'skus'] });
    },
    onError: (err) => setError(formatApiError(err, 'Create failed')),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Competitor SKUs"
        description="Catalog SKUs"
        actions={
          canWrite ? (
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Create
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-end gap-3 bb-panel rounded-xl p-3">
        <Field label="Konk">
          <KonkNameSelect
            allowEmpty
            value={filters.konkName ?? ''}
            onChange={(e) =>
              setSearchParams(
                writeCatalogListSearch(
                  patchCatalogListSearch(filters, {
                    konkName: e.target.value ? e.target.value : null,
                  }),
                ),
              )
            }
          />
        </Field>
        <Field label="isInvalid">
          <TextSelect
            value={filters.isInvalid === undefined ? '' : filters.isInvalid ? 'true' : 'false'}
            onChange={(e) => {
              const raw = e.target.value;
              setSearchParams(
                writeCatalogListSearch(
                  patchCatalogListSearch(filters, {
                    isInvalid: raw === '' ? null : raw === 'true',
                  }),
                ),
              );
            }}
          >
            <option value="">any</option>
            <option value="true">true</option>
            <option value="false">false</option>
          </TextSelect>
        </Field>
      </div>

      <QueryState
        isLoading={listQuery.isLoading}
        error={listQuery.error}
        isEmpty={listQuery.data?.items.length === 0}
        emptyMessage="No SKUs match filters"
        variant="table"
        onRetry={() => void listQuery.refetch()}
      >
        {listQuery.data ? (
          <VirtualizedTable
            rows={listQuery.data.items}
            getRowKey={(row) => row.id}
            emptyMessage="No SKUs match filters"
            onRowClick={(row) => void navigate(`/skus/${row.id}`)}
            columns={[
              {
                id: 'id',
                header: 'Id',
                className: 'font-mono text-xs',
                cell: (row) => (
                  <Link
                    to={`/skus/${row.id}`}
                    className="underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {row.id}
                  </Link>
                ),
              },
              {
                id: 'konk',
                header: 'Konk',
                className: 'font-mono text-xs',
                cell: (row) => row.konkName,
              },
              {
                id: 'productId',
                header: 'Product',
                className: 'font-mono text-xs',
                cell: (row) => row.productId,
              },
              { id: 'title', header: 'Title', cell: (row) => row.title },
              {
                id: 'invalid',
                header: 'Invalid',
                cell: (row) => String(row.isInvalid),
              },
            ]}
          />
        ) : null}
      </QueryState>

      <FormDrawer open={isCreateOpen} onOpenChange={setCreateOpen} title="Create SKU">
        <div className="grid gap-3">
          <Field label="Konk">
            <KonkNameSelect value={konkName} onChange={(e) => setKonkName(e.target.value)} />
          </Field>
          <Field label="Prod">
            <ProdNameSelect value={prodName} onChange={(e) => setProdName(e.target.value)} />
          </Field>
          <Field label="productId">
            <TextInput value={productId} onChange={(e) => setProductId(e.target.value)} />
          </Field>
          <Field label="title">
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </div>
        <Button
          variant="primary"
          disabled={!konkName || !prodName || !productId || !title || createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          Create
        </Button>
        {error ? <Banner tone="error">{error}</Banner> : null}
      </FormDrawer>
    </div>
  );
}
