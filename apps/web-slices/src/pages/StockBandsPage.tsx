import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { formatApiError } from '../lib/apiError.js';
import { listAllKonks } from '../lib/listAllCatalog.js';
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
} from '@balloons/ui';

export function StockBandsPage() {
  const { canWrite } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseCatalogListSearch(searchParams);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [konkName, setKonkName] = useState('');
  const [konkTitle, setKonkTitle] = useState('');
  const [stockMin, setStockMin] = useState('50');
  const [stockMax, setStockMax] = useState('99');
  const [normalMax, setNormalMax] = useState('20');
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setCreateOpen] = useState(false);

  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks', 'all'],
    queryFn: () => listAllKonks(api),
    staleTime: 5 * 60_000,
  });

  const listQuery = useQuery({
    queryKey: ['catalog', 'stock-bands', filters.konkName],
    queryFn: () =>
      api.listStockBands(filters.konkName ? { konkName: filters.konkName } : undefined),
  });

  const seedMutation = useMutation({
    mutationFn: () =>
      api.seedStockBand({
        konk: { name: konkName, title: konkTitle },
        stockMin: Number(stockMin),
        stockMax: Number(stockMax),
        normalMax: Number(normalMax),
      }),
    onSuccess: async () => {
      setError(null);
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'stock-bands'] });
    },
    onError: (err) => {
      setError(formatApiError(err, 'Create failed'));
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Stock bands"
        description="Anomalous stock bands"
        actions={
          canWrite ? (
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Create
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-end gap-3 bb-panel rounded-xl p-3">
        <Field label="Konk filter">
          <KonkNameSelect
            allowEmpty
            value={filters.konkName ?? ''}
            onChange={(e) => {
              setSearchParams(
                writeCatalogListSearch(
                  patchCatalogListSearch(filters, {
                    page: 1,
                    konkName: e.target.value ? e.target.value : null,
                  }),
                ),
              );
            }}
          />
        </Field>
      </div>

      <QueryState
        isLoading={listQuery.isLoading}
        error={listQuery.error}
        isEmpty={listQuery.data?.items.length === 0}
      >
        {listQuery.data ? (
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Id</Th>
                <Th>Konk</Th>
                <Th>Min</Th>
                <Th>Max</Th>
                <Th>Normal max</Th>
              </tr>
            </thead>
            <tbody>
              {listQuery.data.items.map((row) => (
                <tr
                  key={row.id}
                  className="cursor-pointer border-t border-surface-border/60 hover:bg-accent/5"
                  onClick={() => void navigate(`/stock-bands/${row.id}`)}
                >
                  <Td className="font-mono text-xs">
                    <Link className="underline" to={`/stock-bands/${row.id}`}>
                      {row.id}
                    </Link>
                  </Td>
                  <Td className="font-mono text-xs">{row.konk.name}</Td>
                  <Td className="font-mono">{row.stockMin}</Td>
                  <Td className="font-mono">{row.stockMax}</Td>
                  <Td className="font-mono">{row.normalMax}</Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        ) : null}
      </QueryState>

      <FormDrawer open={isCreateOpen} onOpenChange={setCreateOpen} title="Create stock band">
        <div className="grid gap-3">
          <Field label="Konk">
            <KonkNameSelect
              value={konkName}
              onChange={(e) => {
                const next = e.target.value;
                setKonkName(next);
                const match = (konksQuery.data?.items ?? []).find((k) => k.name === next);
                if (match) setKonkTitle(match.title);
              }}
            />
          </Field>
          <Field label="konk.title">
            <TextInput value={konkTitle} onChange={(e) => setKonkTitle(e.target.value)} />
          </Field>
          <Field label="stockMin">
            <TextInput value={stockMin} onChange={(e) => setStockMin(e.target.value)} />
          </Field>
          <Field label="stockMax">
            <TextInput value={stockMax} onChange={(e) => setStockMax(e.target.value)} />
          </Field>
          <Field label="normalMax">
            <TextInput value={normalMax} onChange={(e) => setNormalMax(e.target.value)} />
          </Field>
        </div>
        <Button
          variant="primary"
          disabled={!konkName || seedMutation.isPending}
          onClick={() => seedMutation.mutate()}
        >
          Create
        </Button>
        {error ? <Banner tone="error">{error}</Banner> : null}
      </FormDrawer>
    </div>
  );
}
