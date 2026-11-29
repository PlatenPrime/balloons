import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { ApplyFiltersButton, ReportRangeFilters } from '../components/ReportFilters.js';
import { buildSeriesQuery, readSalesSeries } from '../lib/reportSeries.js';
import { PageHeader, QueryState, Banner, SeriesChart } from '@balloons/ui';
import {
  parseReportRangeSearch,
  writeReportRangeSearch,
  type ReportRangeSearch,
} from '../lib/urlSearch.js';

export function SalesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseReportRangeSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useState<ReportRangeSearch>(applied);

  const query = useQuery({
    queryKey: ['reports', 'sales-series', applied],
    queryFn: () => api.reportSalesSeries(buildSeriesQuery(applied)),
  });

  const { days, summary } = readSalesSeries(query.data);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales series"
        description="Konk + prod rollup (optional skugr filter)"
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
        <Banner tone="info">
          Total salesPcs: {summary.salesPcs} · salesUah: {summary.salesUah}
        </Banner>
      ) : null}

      <QueryState isLoading={query.isLoading} error={query.error} isEmpty={!days.length}>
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
