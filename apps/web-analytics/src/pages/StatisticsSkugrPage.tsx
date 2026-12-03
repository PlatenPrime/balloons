import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Banner,
  Field,
  FilterBar,
  Metric,
  MetricStrip,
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
import { parseSkugrDrillSearch, writeSkugrDrillSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

type SkusSales = {
  skugrTitle: string;
  data: Array<{ skuId: string; title: string; salesPcs: number; salesUah: number }>;
  all: { title: string; salesPcs: number; salesUah: number };
};

export function StatisticsSkugrPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseSkugrDrillSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);

  const skugrsQuery = useQuery({
    queryKey: ['catalog', 'skugrs'],
    queryFn: () => api.listSkugrs(),
    ...catalogQueryOptions,
  });

  const dailyQuery = useQuery({
    queryKey: ['reports', 'skugr-daily', applied],
    queryFn: () =>
      api.reportSkugrDaily({
        skugrId: applied.skugrId,
        dateFrom: applied.dateFrom,
        dateTo: applied.dateTo,
      }) as Promise<Array<{ date: string; stock: number; sales: number; revenue: number }> | null>,
    enabled: applied.skugrId.length > 0,
    ...reportsQueryOptions,
  });

  const skusQuery = useQuery({
    queryKey: ['reports', 'skugr-skus-sales', applied],
    queryFn: () =>
      api.reportSkugrSkusSales({
        skugrId: applied.skugrId,
        dateFrom: applied.dateFrom,
        dateTo: applied.dateTo,
      }) as Promise<SkusSales | null>,
    enabled: applied.skugrId.length > 0,
    ...reportsQueryOptions,
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Statistics · skugr"
        description={
          applied.skugrId
            ? `Daily series and SKU share · ${applied.skugrId}`
            : 'Daily series and SKU share for a group'
        }
        crumbs={[{ label: 'Statistics', to: '/statistics' }, { label: 'Group' }]}
        actions={
          <ApplyFiltersButton
            onClick={() => {
              setSearchParams(writeSkugrDrillSearch(draft));
            }}
          />
        }
      />

      <FilterBar>
        <Field label="Skugr">
          {skugrsQuery.data?.items.length ? (
            <TextSelect
              value={draft.skugrId}
              onChange={(e) => setDraft({ ...draft, skugrId: e.target.value })}
            >
              <option value="">Select…</option>
              {skugrsQuery.data.items.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </TextSelect>
          ) : (
            <TextInput
              value={draft.skugrId}
              onChange={(e) => setDraft({ ...draft, skugrId: e.target.value })}
              placeholder="skugr id"
            />
          )}
        </Field>
        <DateRangeFields
          dateFrom={draft.dateFrom}
          dateTo={draft.dateTo}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
        />
      </FilterBar>

      {!applied.skugrId ? <Banner tone="warn">Pick a skugr to load drill reports.</Banner> : null}

      {skusQuery.data ? (
        <MetricStrip>
          <Metric
            label={skusQuery.data.skugrTitle}
            value={`${skusQuery.data.all.salesPcs} pcs`}
            accent="var(--chart-1)"
          />
          <Metric label="Sales UAH" value={skusQuery.data.all.salesUah} accent="var(--chart-2)" />
        </MetricStrip>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <QueryState
          isLoading={dailyQuery.isLoading}
          error={dailyQuery.error}
          isEmpty={!dailyQuery.data?.length}
          emptyMessage="No daily rows"
          variant="chart"
          onRetry={() => void dailyQuery.refetch()}
        >
          {dailyQuery.data ? (
            <SeriesChart
              data={dailyQuery.data.map((d) => ({
                date: d.date,
                stock: d.stock,
                sales: d.sales,
                revenue: d.revenue,
              }))}
              lines={[
                { key: 'sales', color: 'var(--chart-1)', name: 'Sales' },
                { key: 'stock', color: 'var(--chart-2)', name: 'Stock' },
              ]}
            />
          ) : null}
        </QueryState>

        <QueryState
          isLoading={skusQuery.isLoading}
          error={skusQuery.error}
          isEmpty={!skusQuery.data?.data.length}
          emptyMessage="No SKU totals"
          variant="table"
          onRetry={() => void skusQuery.refetch()}
        >
          {skusQuery.data ? (
            <TableShell>
              <thead className="border-b border-surface-border bg-foreground/5">
                <tr>
                  <Th>SKU</Th>
                  <Th>salesPcs</Th>
                  <Th>salesUah</Th>
                  <Th>Drill</Th>
                </tr>
              </thead>
              <tbody>
                {skusQuery.data.data.map((row) => (
                  <tr key={row.skuId} className="border-t border-surface-border/60">
                    <Td>{row.title}</Td>
                    <Td numeric>{row.salesPcs}</Td>
                    <Td numeric>{row.salesUah}</Td>
                    <Td>
                      <div className="flex flex-wrap gap-3 text-sm">
                        <Link
                          to={`/sku?skuId=${encodeURIComponent(row.skuId)}&date=${encodeURIComponent(applied.dateTo)}`}
                        >
                          Day
                        </Link>
                        <Link
                          to={`/sku/range?skuId=${encodeURIComponent(row.skuId)}&dateFrom=${encodeURIComponent(applied.dateFrom)}&dateTo=${encodeURIComponent(applied.dateTo)}`}
                        >
                          Range
                        </Link>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          ) : null}
        </QueryState>
      </div>
    </div>
  );
}
