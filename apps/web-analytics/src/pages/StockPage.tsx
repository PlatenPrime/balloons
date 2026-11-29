import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Metric, MetricStrip, PageHeader, QueryState, SeriesChart } from '@balloons/ui';
import { api } from '../api/client.js';
import { ApplyFiltersButton, ReportRangeFilters } from '../components/ReportFilters.js';
import { reportsQueryOptions } from '../lib/queryDefaults.js';
import { buildSeriesQuery, readStockSeries } from '../lib/reportSeries.js';
import { parseReportRangeSearch, writeReportRangeSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

export function StockPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseReportRangeSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);

  const query = useQuery({
    queryKey: ['reports', 'stock-series', applied],
    queryFn: () => api.reportStockSeries(buildSeriesQuery(applied)),
    ...reportsQueryOptions,
  });

  const { days, summary } = readStockSeries(query.data);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Stock series"
        description="Stock over time for konk + prod"
        actions={
          <ApplyFiltersButton
            onClick={() => {
              setSearchParams(writeReportRangeSearch(draft));
            }}
          />
        }
      />

      <ReportRangeFilters value={draft} onChange={setDraft} />

      {summary ? (
        <MetricStrip>
          <Metric label="Stock last" value={summary.stockLast ?? '—'} />
        </MetricStrip>
      ) : null}

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        isEmpty={!days.length}
        variant="chart"
        onRetry={() => void query.refetch()}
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
