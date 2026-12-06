import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { formatApiError } from '../lib/apiError.js';
import {
  parseCatalogListSearch,
  patchCatalogListSearch,
  writeCatalogListSearch,
} from '../lib/urlSearch.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  Field,
  FormDrawer,
  TextInput,
  TableShell,
  Th,
  Td,
  PaginationBar,
} from '@balloons/ui';

export function KonksPage() {
  const { canWrite } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseCatalogListSearch(searchParams);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setCreateOpen] = useState(false);

  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks', filters],
    queryFn: () =>
      api.listKonks({
        page: filters.page,
        limit: filters.limit,
        ...(filters.search ? { search: filters.search } : {}),
      }),
  });

  const createMutation = useMutation({
    mutationFn: () => api.seedKonk({ name, title, url }),
    onSuccess: async () => {
      setName('');
      setTitle('');
      setUrl('');
      setError(null);
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'konks'] });
    },
    onError: (err) => {
      setError(formatApiError(err, 'Create failed'));
    },
  });

  const pagination = konksQuery.data?.pagination;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Konks"
        description="Competitor catalog"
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
      </div>

      <QueryState
        isLoading={konksQuery.isLoading}
        error={konksQuery.error}
        isEmpty={konksQuery.data?.items.length === 0}
        emptyMessage="No konks yet. Create the first competitor."
        variant="table"
        onRetry={() => void konksQuery.refetch()}
      >
        {konksQuery.data ? (
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Title</Th>
                <Th>URL</Th>
              </tr>
            </thead>
            <tbody>
              {konksQuery.data.items.map((konk) => (
                <tr key={konk.id} className="border-t border-surface-border/60">
                  <Td>
                    <Link
                      className="inline-flex min-w-0 items-center gap-2 underline"
                      to={`/konks/${konk.name}`}
                    >
                      {konk.imageUrl ? (
                        <span className="bb-entity-thumb h-6 w-6">
                          <img src={konk.imageUrl} alt="" />
                        </span>
                      ) : null}
                      <span className="truncate">{konk.title}</span>
                    </Link>
                  </Td>
                  <Td className="font-mono text-xs">{konk.url || '—'}</Td>
                </tr>
              ))}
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
          disabled={konksQuery.isFetching}
          onPageChange={(page) =>
            setSearchParams(writeCatalogListSearch(patchCatalogListSearch(filters, { page })))
          }
        />
      ) : null}

      <FormDrawer open={isCreateOpen} onOpenChange={setCreateOpen} title="Create konk">
        <div className="grid gap-3">
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Title">
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="URL">
            <TextInput value={url} onChange={(e) => setUrl(e.target.value)} />
          </Field>
        </div>
        <Button
          variant="primary"
          disabled={!name || !title || createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          Create
        </Button>
        {error ? <Banner tone="error">{error}</Banner> : null}
      </FormDrawer>
    </div>
  );
}
