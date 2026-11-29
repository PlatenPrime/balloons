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
  TableShell,
  Th,
  Td,
} from '@balloons/ui';

type PackFlipPreview = {
  konkName: string;
  items: Array<{ productId: string; decisions: unknown[] }>;
};

type PackFlipApply = {
  konkName: string;
  applied: number;
  skipped: number;
};

function asPreview(value: unknown): PackFlipPreview | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as PackFlipPreview;
  if (typeof v.konkName !== 'string' || !Array.isArray(v.items)) return null;
  return v;
}

function asApply(value: unknown): PackFlipApply | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as PackFlipApply;
  if (
    typeof v.konkName !== 'string' ||
    typeof v.applied !== 'number' ||
    typeof v.skipped !== 'number'
  ) {
    return null;
  }
  return v;
}

export function PackFlipsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseCorrectionsSearch(searchParams);

  const [draftKonk, setDraftKonk] = useState(filters.konk);
  const [draftProductIds, setDraftProductIds] = useState(filters.productIds);
  const [draftFrom, setDraftFrom] = useState(filters.dateFrom);
  const [draftTo, setDraftTo] = useState(filters.dateTo);
  const [hasRun, setHasRun] = useState(false);
  const [preview, setPreview] = useState<PackFlipPreview | null>(null);
  const [applyResult, setApplyResult] = useState<PackFlipApply | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraftKonk(filters.konk);
    setDraftProductIds(filters.productIds);
    setDraftFrom(filters.dateFrom);
    setDraftTo(filters.dateTo);
    setHasRun(false);
    setPreview(null);
    setApplyResult(null);
  }, [filters.konk, filters.productIds, filters.dateFrom, filters.dateTo]);

  const productIds = filters.productIds
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const body = () => ({
    konk: filters.konk,
    productIds,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
  });

  const applyFilters = () => {
    setSearchParams(
      writeCorrectionsSearch({
        konk: draftKonk,
        productIds: draftProductIds,
        dateFrom: draftFrom,
        dateTo: draftTo,
      }),
    );
  };

  const previewMutation = useMutation({
    mutationFn: () => {
      const capError = validateRangeCap(filters.dateFrom, filters.dateTo, 'discover');
      if (capError) throw new Error(capError);
      return api.previewPackFlips(body());
    },
    onSuccess: (raw) => {
      setError(null);
      setApplyResult(null);
      const parsed = asPreview(raw);
      if (!parsed) {
        setError('Unexpected preview payload');
        return;
      }
      setPreview(parsed);
      setHasRun(true);
    },
    onError: (err) => {
      setError(formatApiError(err, err instanceof Error ? err.message : 'Preview failed'));
    },
  });

  const applyMutation = useMutation({
    mutationFn: () => {
      const capError = validateRangeCap(filters.dateFrom, filters.dateTo, 'patch');
      if (capError) throw new Error(capError);
      return api.applyPackFlips(body());
    },
    onSuccess: (raw) => {
      setError(null);
      const parsed = asApply(raw);
      if (!parsed) {
        setError('Unexpected apply payload');
        return;
      }
      setApplyResult(parsed);
    },
    onError: (err) => {
      setError(formatApiError(err, err instanceof Error ? err.message : 'Apply failed'));
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pack-flips"
        description="Preview pack-flip range → apply (discover ≤93d, apply ≤366d)"
        actions={
          <Link className="text-sm text-accent underline" to="/slices">
            ← Day slices
          </Link>
        }
      />

      <div className="grid gap-3 bb-panel rounded-xl p-4 md:grid-cols-2">
        <Field label="Konk">
          <KonkNameSelect value={draftKonk} onChange={(e) => setDraftKonk(e.target.value)} />
        </Field>
        <Field label="productIds" hint="comma / whitespace separated">
          <TextTextarea
            value={draftProductIds}
            onChange={(e) => setDraftProductIds(e.target.value)}
            className="min-h-20"
          />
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
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={applyFilters}>Apply filters</Button>
        <Button
          variant="primary"
          disabled={previewMutation.isPending || productIds.length === 0}
          onClick={() => previewMutation.mutate()}
        >
          Preview
        </Button>
        <ConfirmButton
          label="Apply"
          title="Apply pack-flips?"
          description="This writes corrections for the previewed products in the selected range."
          confirmLabel="Apply"
          disabled={!hasRun || applyMutation.isPending || productIds.length === 0}
          onConfirm={() => applyMutation.mutate()}
        />
      </div>

      {error ? <Banner tone="error">{error}</Banner> : null}
      {applyResult ? (
        <Banner tone="success">
          Applied {applyResult.applied}, skipped {applyResult.skipped} ({applyResult.konkName})
        </Banner>
      ) : null}

      {hasRun && preview ? (
        <TableShell>
          <thead className="border-b border-surface-border bg-foreground/5">
            <tr>
              <Th>Product</Th>
              <Th>Decisions</Th>
            </tr>
          </thead>
          <tbody>
            {preview.items.length === 0 ? (
              <tr>
                <Td colSpan={2}>No pack-flip decisions in range</Td>
              </tr>
            ) : (
              preview.items.map((item) => (
                <tr key={item.productId} className="border-t border-surface-border/60">
                  <Td className="font-mono text-xs">{item.productId}</Td>
                  <Td className="font-mono text-xs">{item.decisions.length}</Td>
                </tr>
              ))
            )}
          </tbody>
        </TableShell>
      ) : (
        <Banner tone="info">Set filters, then run Preview (not auto-run on load).</Banner>
      )}
    </div>
  );
}
