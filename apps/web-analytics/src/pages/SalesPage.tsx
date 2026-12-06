import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Metric, MetricStrip, PageHeader, QueryState, SeriesChart } from '@balloons/ui';
import { api } from '../api/client.js';
import { ApplyFiltersButton, ReportRangeFilters } from '../components/ReportFilters.js';
import { reportsQueryOptions } from '../lib/queryDefaults.js';
import { buildSeriesQuery, readSalesSeries } from '../lib/reportSeries.js';
import { buildSlicesDayHref } from '../lib/siblingApp.js';
import { parseReportRangeSearch, writeReportRangeSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

export function SalesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseReportRangeSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);
  const canQuery = applied.konk.length > 0 && applied.prod.length > 0;

  const query = useQuery({
    queryKey: ['reports', 'sales-series', applied],
    queryFn: () => api.reportSalesSeries(buildSeriesQuery(applied)),
    enabled: canQuery,
    ...reportsQueryOptions,
  });

  const { days, summary } = readSalesSeries(query.data);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales series"
        description="Konk + prod rollup (optional skugr filter)"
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
          <Metric label="Sales pcs" value={summary.salesPcs} accent="var(--chart-1)" />
          <Metric label="Sales UAH" value={summary.salesUah} accent="var(--chart-2)" />
        </MetricStrip>
      ) : null}

      <QueryState
        isLoading={canQuery && query.isLoading}
        error={query.error}
        isEmpty={!canQuery || !days.length}
        emptyMessage={canQuery ? 'No sales in range' : 'Select konk and prod, then Apply'}
        variant="chart"
        {...(canQuery ? { onRetry: () => void query.refetch() } : {})}
      >
        <SeriesChart
          data={days}
          lines={[
            { key: 'sales', color: 'var(--chart-1)', name: 'Sales pcs' },
            { key: 'revenue', color: 'var(--chart-2)', name: 'Revenue' },
          ]}
        />
      </QueryState>
    </div>
  );
}
