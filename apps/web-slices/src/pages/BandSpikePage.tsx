import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { formatApiError } from '../lib/apiError.js';
import { validateRangeCap } from '../lib/rangeCap.js';
import {
  dateInputToWireDay,
  parseCorrectionsSearch,
  wireDayToDateInput,
  writeCorrectionsSearch,
} from '../lib/urlSearch.js';
import {
  PageHeader,
  Banner,
  Button,
  ConfirmButton,
  Field,
  TextInput,
  TextTextarea,
  VirtualizedTable,
} from '@balloons/ui';

type DiscoverItem = {
  productId: string;
  runs: Array<{ dateFromMs: number; dateToMs: number; peakStock: number }>;
};

type DiscoverResult = {
  konkName: string;
  items: DiscoverItem[];
};

function asDiscover(value: unknown): DiscoverResult | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as DiscoverResult;
  if (typeof v.konkName !== 'string' || !Array.isArray(v.items)) return null;
  return v;
}

export function BandSpikePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseCorrectionsSearch(searchParams);

  const [draftKonk, setDraftKonk] = useState(filters.konk);
  const [draftProductIds, setDraftProductIds] = useState(filters.productIds);
  const [draftFrom, setDraftFrom] = useState(filters.dateFrom);
  const [draftTo, setDraftTo] = useState(filters.dateTo);
  const [draftStockMin, setDraftStockMin] = useState(filters.stockMin ?? '50');
  const [draftStockMax, setDraftStockMax] = useState(filters.stockMax ?? '99');
  const [draftNormalMax, setDraftNormalMax] = useState(filters.normalMax ?? '20');
  const [hasRun, setHasRun] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [discover, setDiscover] = useState<DiscoverResult | null>(null);
  const [correctSummary, setCorrectSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraftKonk(filters.konk);
    setDraftProductIds(filters.productIds);
    setDraftFrom(filters.dateFrom);
    setDraftTo(filters.dateTo);
    setDraftStockMin(filters.stockMin ?? '50');
    setDraftStockMax(filters.stockMax ?? '99');
    setDraftNormalMax(filters.normalMax ?? '20');
    setHasRun(false);
    setDiscover(null);
    setCorrectSummary(null);
    setSelectedProductId('');
  }, [
    filters.konk,
    filters.productIds,
    filters.dateFrom,
    filters.dateTo,
    filters.stockMin,
    filters.stockMax,
    filters.normalMax,
  ]);

  const productIds = filters.productIds
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const stockMin = Number(filters.stockMin ?? '50');
  const stockMax = Number(filters.stockMax ?? '99');
  const normalMax = Number(filters.normalMax ?? '20');

  const applyFilters = () => {
    setSearchParams(
      writeCorrectionsSearch({
        konk: draftKonk,
        productIds: draftProductIds,
        dateFrom: draftFrom,
        dateTo: draftTo,
        stockMin: draftStockMin,
        stockMax: draftStockMax,
        normalMax: draftNormalMax,
      }),
    );
  };

  const discoverMutation = useMutation({
    mutationFn: () => {
      const capError = validateRangeCap(filters.dateFrom, filters.dateTo, 'discover');
      if (capError) throw new Error(capError);
      return api.discoverBandSpike({
        konk: filters.konk,
        productIds,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        stockMin,
        stockMax,
        normalMax,
      });
    },
    onSuccess: (raw) => {
      setError(null);
      setCorrectSummary(null);
      const parsed = asDiscover(raw);
      if (!parsed) {
        setError('Unexpected discover payload');
        return;
      }
      setDiscover(parsed);
      setHasRun(true);
      const first = parsed.items[0];
      if (first) setSelectedProductId(first.productId);
    },
    onError: (err) => {
      setError(formatApiError(err, err instanceof Error ? err.message : 'Discover failed'));
    },
  });

  const correctMutation = useMutation({
    mutationFn: (apply: boolean) => {
      const capError = validateRangeCap(filters.dateFrom, filters.dateTo, 'post-correct');
      if (capError) throw new Error(capError);
      return api.correctBandSpike({
        konk: filters.konk,
        productId: selectedProductId,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        band: {
          bandMin: stockMin,
          bandMax: stockMax,
          normalMax,
        },
        apply,
      });
    },
    onSuccess: (raw, apply) => {
      setError(null);
      const result = raw as { applied?: number; preview?: { patches?: unknown[] } };
      setCorrectSummary(
        apply
          ? `Applied ${result.applied ?? 0} patches`
          : `Preview patches: ${result.preview?.patches?.length ?? 0}`,
      );
    },
    onError: (err) => {
      setError(formatApiError(err, err instanceof Error ? err.message : 'Correct failed'));
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Band-spike"
        description="Discover spikes (≤93d) → correct (≤31d post-correct)"
        actions={
          <Link
            className="text-sm text-accent underline"
            to={`/slices?konk=${encodeURIComponent(filters.konk)}&day=${encodeURIComponent(dateInputToWireDay(filters.dateTo))}`}
          >
            ← Day slices
          </Link>
        }
      />

      <div className="grid gap-3 bb-panel rounded-xl p-4 md:grid-cols-3">
        <Field label="Konk">
          <KonkNameSelect value={draftKonk} onChange={(e) => setDraftKonk(e.target.value)} />
        </Field>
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
        <Field label="stockMin">
          <TextInput value={draftStockMin} onChange={(e) => setDraftStockMin(e.target.value)} />
        </Field>
        <Field label="stockMax">
          <TextInput value={draftStockMax} onChange={(e) => setDraftStockMax(e.target.value)} />
        </Field>
        <Field label="normalMax">
          <TextInput value={draftNormalMax} onChange={(e) => setDraftNormalMax(e.target.value)} />
        </Field>
        <div className="md:col-span-3">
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
          disabled={discoverMutation.isPending || productIds.length === 0}
          onClick={() => discoverMutation.mutate()}
        >
          Discover
        </Button>
        <Button
          disabled={!hasRun || !selectedProductId || correctMutation.isPending}
          onClick={() => correctMutation.mutate(false)}
        >
          Preview correct
        </Button>
        <ConfirmButton
          label="Apply correct"
          title="Apply the band correction?"
          description="This writes the correction for the selected product. Preview first if you have not."
          confirmLabel="Apply correct"
          disabled={!hasRun || !selectedProductId || correctMutation.isPending}
          onConfirm={() => correctMutation.mutate(true)}
        />
      </div>

      {error ? <Banner tone="error">{error}</Banner> : null}
      {correctSummary ? <Banner tone="success">{correctSummary}</Banner> : null}

      {hasRun && discover ? (
        <VirtualizedTable
          rows={discover.items}
          getRowKey={(item) => item.productId}
          emptyMessage="No spikes found"
          columns={[
            {
              id: 'productId',
              header: 'Product',
              className: 'font-mono text-xs',
              cell: (item) => item.productId,
            },
            {
              id: 'runs',
              header: 'Runs',
              numeric: true,
              cell: (item) => item.runs.length,
            },
            {
              id: 'peak',
              header: 'Peak',
              className: 'font-mono',
              cell: (item) => item.runs.map((r) => r.peakStock).join(', ') || '—',
            },
            {
              id: 'select',
              header: '',
              cell: (item) => (
                <Button onClick={() => setSelectedProductId(item.productId)}>Select</Button>
              ),
            },
          ]}
        />
      ) : (
        <Banner tone="info">Set filters, then Discover (not auto-run on load).</Banner>
      )}

      {selectedProductId ? (
        <Banner tone="info">
          Selected product <span className="font-mono">{selectedProductId}</span>
        </Banner>
      ) : null}
    </div>
  );
}
