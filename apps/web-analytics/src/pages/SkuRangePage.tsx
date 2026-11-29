import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Banner,
  Field,
  PageHeader,
  QueryState,
  SeriesChart,
  TableShell,
  Td,
  TextInput,
  TextSelect,
  Th,
} from '@balloons/ui';
import { api } from '../api/client.js';
import { ApplyFiltersButton, DateRangeFields } from '../components/ReportFilters.js';
import { catalogQueryOptions, reportsQueryOptions } from '../lib/queryDefaults.js';
import { parseSkuRangeSearch, writeSkuRangeSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

type SkuDay = {
  date: string;
  sales: number;
  revenue: number;
  price: number;
  isDeliveryDay: boolean;
};

export function SkuRangePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseSkuRangeSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);

  const skusQuery = useQuery({
    queryKey: ['catalog', 'skus'],
    queryFn: () => api.listSkus(),
    ...catalogQueryOptions,
  });

  const query = useQuery({
    queryKey: ['reports', 'sku-range', applied],
    queryFn: () =>
      api.reportSkuRange({
        skuId: applied.skuId,
        dateFrom: applied.dateFrom,
        dateTo: applied.dateTo,
      }) as Promise<SkuDay[] | null>,
    enabled: applied.skuId.length > 0,
    ...reportsQueryOptions,
  });

  const days = query.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="SKU · range"
        description="Daily sales/revenue for a competitor SKU"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link className="text-sm text-sky-700 underline" to="/statistics">
              ← Statistics
            </Link>
            <ApplyFiltersButton
              onClick={() => {
                setSearchParams(writeSkuRangeSearch(draft));
              }}
            />
          </div>
        }
      />

      <div className="grid gap-3 rounded-xl bb-glass p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="SKU">
          {skusQuery.data?.items.length ? (
            <TextSelect
              value={draft.skuId}
              onChange={(e) => setDraft({ ...draft, skuId: e.target.value })}
            >
              <option value="">Select…</option>
              {skusQuery.data.items.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.id})
                </option>
              ))}
            </TextSelect>
          ) : (
            <TextInput
              value={draft.skuId}
              onChange={(e) => setDraft({ ...draft, skuId: e.target.value })}
              placeholder="sku id"
            />
          )}
        </Field>
        <DateRangeFields
          dateFrom={draft.dateFrom}
          dateTo={draft.dateTo}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
        />
      </div>

      {!applied.skuId ? <Banner tone="warn">Pick a SKU, then Apply.</Banner> : null}

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        isEmpty={days.length === 0}
        emptyMessage="No daily rows"
        variant="chart"
        onRetry={() => void query.refetch()}
      >
        <SeriesChart
          data={days.map((d) => ({
            date: d.date,
            sales: d.sales,
            revenue: d.revenue,
          }))}
          lines={[
            { key: 'sales', color: 'var(--chart-1)', name: 'Sales' },
            { key: 'revenue', color: 'var(--chart-2)', name: 'Revenue' },
          ]}
        />
        <TableShell>
          <thead className="border-b border-surface-border bg-foreground/5">
            <tr>
              <Th>Date</Th>
              <Th>sales</Th>
              <Th>revenue</Th>
              <Th>price</Th>
              <Th>delivery</Th>
            </tr>
          </thead>
          <tbody>
            {days.map((row) => (
              <tr key={row.date} className="border-t border-surface-border/60">
                <Td className="font-mono text-xs">{row.date}</Td>
                <Td>{row.sales}</Td>
                <Td>{row.revenue}</Td>
                <Td>{row.price}</Td>
                <Td>{row.isDeliveryDay ? 'yes' : '—'}</Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      </QueryState>
    </div>
  );
}
