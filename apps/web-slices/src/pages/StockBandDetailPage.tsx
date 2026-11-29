import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { JobStatusBadge } from '../components/JobStatusBadge.js';
import { useSliceJobPoll } from '../hooks/useSliceJobPoll.js';
import { formatApiError } from '../lib/apiError.js';
import { validateRangeCap } from '../lib/rangeCap.js';
import {
  DEFAULT_SLICE_KONK,
  dateInputToWireDay,
  parseCorrectionsSearch,
  wireDayToDateInput,
  writeCorrectionsSearch,
} from '../lib/urlSearch.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  ConfirmButton,
  Field,
  TextInput,
  TextTextarea,
  TableShell,
  Th,
  Td,
} from '@balloons/ui';

type DiscoverItem = {
  productId: string;
  runs?: Array<{ peakStock?: number }>;
  peakStock?: number;
};

function parseDiscoverItems(raw: unknown): DiscoverItem[] {
  if (!raw || typeof raw !== 'object') return [];
  const items = (raw as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  return items.filter((row): row is DiscoverItem => {
    return Boolean(
      row && typeof row === 'object' && typeof (row as DiscoverItem).productId === 'string',
    );
  });
}

export function StockBandDetailPage() {
  const { id = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseCorrectionsSearch(searchParams);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [stockMin, setStockMin] = useState('');
  const [stockMax, setStockMax] = useState('');
  const [normalMax, setNormalMax] = useState('');
  const [draftProductIds, setDraftProductIds] = useState(filters.productIds);
  const [draftFrom, setDraftFrom] = useState(filters.dateFrom);
  const [draftTo, setDraftTo] = useState(filters.dateTo);
  const [hasRun, setHasRun] = useState(false);
  const [discoverItems, setDiscoverItems] = useState<DiscoverItem[]>([]);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const bandQuery = useQuery({
    queryKey: ['catalog', 'stock-bands', id],
    queryFn: () => api.getStockBand(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (!bandQuery.data) return;
    setStockMin(String(bandQuery.data.stockMin));
    setStockMax(String(bandQuery.data.stockMax));
    setNormalMax(String(bandQuery.data.normalMax));
  }, [bandQuery.data]);

  useEffect(() => {
    setDraftProductIds(filters.productIds);
    setDraftFrom(filters.dateFrom);
    setDraftTo(filters.dateTo);
    setHasRun(false);
    setDiscoverItems([]);
  }, [filters.productIds, filters.dateFrom, filters.dateTo]);

  const jobPoll = useSliceJobPoll(jobId);

  const productIds = filters.productIds
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const applyFilters = () => {
    // Band entity is authoritative; use ?? so empty strings are preserved (not treated as missing).
    // filters.konk is always set by parseCorrectionsSearch (defaults to DEFAULT_SLICE_KONK).
    const konk = bandQuery.data?.konk.name ?? filters.konk ?? DEFAULT_SLICE_KONK;
    setSearchParams(
      writeCorrectionsSearch({
        konk,
        productIds: draftProductIds,
        dateFrom: draftFrom,
        dateTo: draftTo,
      }),
    );
  };

  const updateMutation = useMutation({
    mutationFn: () => {
      const band = bandQuery.data!;
      return api.updateStockBand(id, {
        id,
        konk: band.konk,
        stockMin: Number(stockMin),
        stockMax: Number(stockMax),
        normalMax: Number(normalMax),
      });
    },
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'stock-bands'] });
    },
    onError: (err) => {
      setError(formatApiError(err, 'Update failed'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteStockBand(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'stock-bands'] });
      void navigate('/stock-bands');
    },
    onError: (err) => {
      setError(formatApiError(err, 'Delete failed'));
    },
  });

  const discoverMutation = useMutation({
    mutationFn: () => {
      const capError = validateRangeCap(filters.dateFrom, filters.dateTo, 'discover');
      if (capError) throw new Error(capError);
      return api.discoverStockBand({
        bandId: id,
        productIds,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
      });
    },
    onSuccess: (raw) => {
      setError(null);
      setDiscoverItems(parseDiscoverItems(raw));
      setHasRun(true);
    },
    onError: (err) => {
      setError(formatApiError(err, err instanceof Error ? err.message : 'Discover failed'));
    },
  });

  const batchMutation = useMutation({
    mutationFn: () => {
      const capError = validateRangeCap(filters.dateFrom, filters.dateTo, 'patch');
      if (capError) throw new Error(capError);
      return api.batchCorrectStockBand({
        bandId: id,
        productIds,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
      });
    },
    onSuccess: (job) => {
      setError(null);
      setJobId(job.id);
      void queryClient.invalidateQueries({ queryKey: ['slice-jobs'] });
    },
    onError: (err) => {
      setError(formatApiError(err, err instanceof Error ? err.message : 'Batch correct failed'));
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={bandQuery.data ? `Band ${bandQuery.data.id}` : id}
        description="Update / delete / discover (≤93d) / batch-correct (≤366d)"
        actions={
          <Link className="text-sm text-accent underline" to="/stock-bands">
            ← Stock bands
          </Link>
        }
      />

      <QueryState
        isLoading={bandQuery.isLoading}
        error={bandQuery.error}
        onRetry={() => void bandQuery.refetch()}
      >
        {bandQuery.data ? (
          <dl className="grid gap-2 bb-panel rounded-xl p-4 text-sm md:grid-cols-2">
            <div>
              <dt className="text-muted">Konk</dt>
              <dd className="font-mono text-xs">
                {bandQuery.data.konk.name} ({bandQuery.data.konk.title})
              </dd>
            </div>
            <div>
              <dt className="text-muted">Id</dt>
              <dd className="font-mono text-xs">{bandQuery.data.id}</dd>
            </div>
          </dl>
        ) : null}
      </QueryState>

      <section className="space-y-3 bb-panel rounded-xl p-4">
        <h2 className="text-sm font-semibold text-foreground">Update</h2>
        <div className="grid gap-3 md:grid-cols-3">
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
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            disabled={!bandQuery.data || updateMutation.isPending}
            onClick={() => updateMutation.mutate()}
          >
            Save
          </Button>
        </div>
      </section>

      <section className="space-y-2 rounded-xl border border-danger/40 p-4">
        <h2 className="text-sm font-semibold text-danger">Danger zone</h2>
        <p className="text-sm text-muted">
          Deleting removes this stock band from the local catalog.
        </p>
        <ConfirmButton
          label="Delete"
          title="Delete this band?"
          description="This removes the band from the local catalog and cannot be undone."
          confirmLabel="Delete"
          disabled={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate()}
        />
      </section>

      <section className="space-y-3 bb-panel rounded-xl p-4">
        <h2 className="text-sm font-semibold text-foreground">Discover / batch-correct</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="dateFrom">
            <TextInput
              type="date"
              value={wireDayToDateInput(draftFrom)}
              onChange={(e) => setDraftFrom(dateInputToWireDay(e.target.value))}
            />
          </Field>
          <Field label="dateTo">
            <TextInput
              type="date"
              value={wireDayToDateInput(draftTo)}
              onChange={(e) => setDraftTo(dateInputToWireDay(e.target.value))}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="productIds">
              <TextTextarea
                value={draftProductIds}
                onChange={(e) => setDraftProductIds(e.target.value)}
              />
            </Field>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={applyFilters}>Apply filters</Button>
          <Button
            variant="primary"
            disabled={productIds.length === 0 || discoverMutation.isPending}
            onClick={() => discoverMutation.mutate()}
          >
            Discover
          </Button>
          <Button
            disabled={!hasRun || productIds.length === 0 || batchMutation.isPending}
            onClick={() => batchMutation.mutate()}
          >
            Batch correct
          </Button>
        </div>
        {jobId ? (
          <Banner tone="info">
            Job <span className="font-mono">{jobId}</span>{' '}
            {jobPoll.data ? <JobStatusBadge status={jobPoll.data.status} /> : null}
          </Banner>
        ) : null}
        {hasRun ? (
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Product</Th>
                <Th>Runs</Th>
                <Th>Peak</Th>
              </tr>
            </thead>
            <tbody>
              {discoverItems.length === 0 ? (
                <tr>
                  <Td colSpan={3}>No discover hits</Td>
                </tr>
              ) : (
                discoverItems.map((item) => (
                  <tr key={item.productId} className="border-t border-surface-border/60">
                    <Td className="font-mono text-xs">{item.productId}</Td>
                    <Td>{item.runs?.length ?? '—'}</Td>
                    <Td className="font-mono">
                      {item.runs
                        ?.map((r) => r.peakStock)
                        .filter((n) => n !== undefined)
                        .join(', ') ||
                        item.peakStock ||
                        '—'}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </TableShell>
        ) : (
          <Banner tone="info">Apply filters, then Discover (not auto-run on load).</Banner>
        )}
      </section>

      {error ? <Banner tone="error">{error}</Banner> : null}
    </div>
  );
}
