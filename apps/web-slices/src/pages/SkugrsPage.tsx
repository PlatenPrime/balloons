import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { EntityLabelCell } from '../components/EntityLabelCell.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { ProdNameSelect } from '../components/ProdNameSelect.js';
import { useCatalogLabelMaps } from '../hooks/useCatalogLabelMaps.js';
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
  TableShell,
  Th,
  Td,
  PaginationBar,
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
  const queryClient = useQueryClient();

  const [konkName, setKonkName] = useState('');
  const [prodName, setProdName] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const { konkByName, prodByName } = useCatalogLabelMaps();

  const listQuery = useQuery({
    queryKey: ['catalog', 'skugrs', filters],
    queryFn: () =>
      api.listSkugrs({
        page: filters.page,
        limit: filters.limit,
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.konkName ? { konkName: filters.konkName } : {}),
        ...(filters.prodName ? { prodName: filters.prodName } : {}),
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

  const pagination = listQuery.data?.pagination;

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
        <Field label="Search">
          <TextInput
            value={filters.search ?? ''}
            placeholder="Title…"
            onChange={(e) =>
              setSearchParams(
                writeCatalogListSearch(
                  patchCatalogListSearch(filters, {
                    search: e.target.value ? e.target.value : null,
                  }),
                ),
              )
            }
          />
        </Field>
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
        <Field label="Prod">
          <ProdNameSelect
            allowEmpty
            value={filters.prodName ?? ''}
            onChange={(e) =>
              setSearchParams(
                writeCatalogListSearch(
                  patchCatalogListSearch(filters, {
                    prodName: e.target.value ? e.target.value : null,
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
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Title</Th>
                <Th>Konk</Th>
                <Th>Prod</Th>
                <Th>Sliced</Th>
              </tr>
            </thead>
            <tbody>
              {listQuery.data.items.map((row) => {
                const konk = konkByName.get(row.konkName);
                const prod = prodByName.get(row.prodName);
                return (
                  <tr key={row.id} className="border-t border-surface-border/60">
                    <Td>
                      <Link to={`/skugrs/${row.id}`} className="underline">
                        {row.title}
                      </Link>
                    </Td>
                    <Td>
                      <EntityLabelCell
                        {...(konk?.title ? { title: konk.title } : {})}
                        {...(konk?.imageUrl ? { imageUrl: konk.imageUrl } : {})}
                        fallback={row.konkName}
                      />
                    </Td>
                    <Td>
                      <EntityLabelCell
                        {...(prod?.title ? { title: prod.title } : {})}
                        {...(prod?.imageUrl ? { imageUrl: prod.imageUrl } : {})}
                        fallback={row.prodName}
                      />
                    </Td>
                    <Td>{String(row.isSliced)}</Td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>
        ) : null}
      </QueryState>

      {pagination ? (
        <PaginationBar
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          hasNext={pagination.hasNext}
          hasPrev={pagination.hasPrev}
          disabled={listQuery.isFetching}
          onPageChange={(page) =>
            setSearchParams(writeCatalogListSearch(patchCatalogListSearch(filters, { page })))
          }
        />
      ) : null}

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
