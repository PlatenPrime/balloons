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

export function SkugrsPage() {
  const { canWrite } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseCatalogListSearch(searchParams);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [konkName, setKonkName] = useState('');
  const [prodName, setProdName] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setCreateOpen] = useState(false);

  const listQuery = useQuery({
    queryKey: ['catalog', 'skugrs', filters],
    queryFn: () =>
      api.listSkugrs({
        ...(filters.konkName ? { konkName: filters.konkName } : {}),
        ...(filters.isSliced !== undefined ? { isSliced: filters.isSliced } : {}),
      }),
  });

  const createMutation = useMutation({
    mutationFn: () => api.seedSkugr({ konkName, prodName, title }),
    onSuccess: async () => {
      setError(null);
      setTitle('');
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'skugrs'] });
    },
    onError: (err) => setError(formatApiError(err, 'Create failed')),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Skugrs"
        description="Product groups"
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
        <Field label="isSliced">
          <TextSelect
            value={filters.isSliced === undefined ? '' : filters.isSliced ? 'true' : 'false'}
            onChange={(e) => {
              const raw = e.target.value;
              setSearchParams(
                writeCatalogListSearch(
                  patchCatalogListSearch(filters, {
                    isSliced: raw === '' ? null : raw === 'true',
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
        emptyMessage="No skugrs match filters"
        variant="table"
        onRetry={() => void listQuery.refetch()}
      >
        {listQuery.data ? (
          <VirtualizedTable
            rows={listQuery.data.items}
            getRowKey={(row) => row.id}
            emptyMessage="No skugrs match filters"
            onRowClick={(row) => void navigate(`/skugrs/${row.id}`)}
            columns={[
              {
                id: 'id',
                header: 'Id',
                className: 'font-mono text-xs',
                cell: (row) => (
                  <Link
                    to={`/skugrs/${row.id}`}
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
                id: 'prod',
                header: 'Prod',
                className: 'font-mono text-xs',
                cell: (row) => row.prodName,
              },
              { id: 'title', header: 'Title', cell: (row) => row.title },
              {
                id: 'sliced',
                header: 'Sliced',
                cell: (row) => String(row.isSliced),
              },
            ]}
          />
        ) : null}
      </QueryState>

      <FormDrawer open={isCreateOpen} onOpenChange={setCreateOpen} title="Create skugr">
        <div className="grid gap-3">
          <Field label="Konk">
            <KonkNameSelect value={konkName} onChange={(e) => setKonkName(e.target.value)} />
          </Field>
          <Field label="Prod">
            <ProdNameSelect value={prodName} onChange={(e) => setProdName(e.target.value)} />
          </Field>
          <Field label="Title">
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </div>
        <Button
          variant="primary"
          disabled={!konkName || !prodName || !title || createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          Create
        </Button>
        {error ? <Banner tone="error">{error}</Banner> : null}
      </FormDrawer>
    </div>
  );
}
