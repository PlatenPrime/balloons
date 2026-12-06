import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Metric, MetricStrip, PageHeader, QueryState, SeriesChart } from '@balloons/ui';
import { api } from '../api/client.js';
import { ApplyFiltersButton, ReportRangeFilters } from '../components/ReportFilters.js';
import { reportsQueryOptions } from '../lib/queryDefaults.js';
import { buildSeriesQuery, readStockSeries } from '../lib/reportSeries.js';
import { buildSlicesDayHref } from '../lib/siblingApp.js';
import { parseReportRangeSearch, writeReportRangeSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

export function StockPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseReportRangeSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);
  const canQuery = applied.konk.length > 0 && applied.prod.length > 0;

  const query = useQuery({
    queryKey: ['reports', 'stock-series', applied],
    queryFn: () => api.reportStockSeries(buildSeriesQuery(applied)),
    enabled: canQuery,
    ...reportsQueryOptions,
  });

  const { days, summary } = readStockSeries(query.data);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Stock series"
        description="Stock over time for konk + prod"
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <a
              className="text-sm text-accent underline"
              href={buildSlicesDayHref({
                konk: applied.konk,
                dateFrom: applied.dateFrom,
                dateTo: applied.dateTo,
              })}
              target="_blank"
              rel="noreferrer"
            >
              Ops day →
            </a>
            <ApplyFiltersButton
              onClick={() => {
                setSearchParams(writeReportRangeSearch(draft));
              }}
            />
          </div>
        }
      />

      <ReportRangeFilters value={draft} onChange={setDraft} />

      {summary ? (
        <MetricStrip>
          <Metric label="Stock last" value={summary.stockLast ?? '—'} accent="var(--chart-2)" />
        </MetricStrip>
      ) : null}

      <QueryState
        isLoading={canQuery && query.isLoading}
        error={query.error}
        isEmpty={!canQuery || !days.length}
        emptyMessage={canQuery ? 'No stock in range' : 'Select konk and prod, then Apply'}
        variant="chart"
        {...(canQuery ? { onRetry: () => void query.refetch() } : {})}
      >
        <SeriesChart
          variant="area"
          data={days}
          lines={[{ key: 'stock', color: 'var(--chart-2)', name: 'Stock' }]}
        />
      </QueryState>
    </div>
  );
}
