import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Field,
  Metric,
  MetricStrip,
  PageHeader,
  PieChartCard,
  QueryState,
  TextSelect,
} from '@balloons/ui';
import { api } from '../api/client.js';
import { ApplyFiltersButton, DateRangeFields } from '../components/ReportFilters.js';
import { catalogQueryOptions, reportsQueryOptions } from '../lib/queryDefaults.js';
import { prefetchKonkProdGroups } from '../lib/prefetchReports.js';
import { mapNamedSalesPie, type SalesPcsRow } from '../lib/reportPies.js';
import { parseKonkDateRangeSearch, writeKonkDateRangeSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

type ManufacturersPie = {
  data: Record<string, SalesPcsRow>;
  all: SalesPcsRow;
};

export function StatisticsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseKonkDateRangeSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);

  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks'],
    queryFn: () => api.listKonks(),
    ...catalogQueryOptions,
  });

  const query = useQuery({
    queryKey: ['reports', 'manufacturers-pie', applied],
    queryFn: () =>
      api.reportManufacturersPie({
        konk: applied.konk,
        dateFrom: applied.dateFrom,
        dateTo: applied.dateTo,
      }) as Promise<ManufacturersPie>,
    ...reportsQueryOptions,
  });

  const pieData = mapNamedSalesPie(query.data?.data).map((row) => ({
    name: row.name,
    value: row.value,
    prodName: row.key,
  }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Statistics"
        description="Manufacturer pie for a konk · drill into prod"
        actions={
          <ApplyFiltersButton
            onClick={() => {
              setSearchParams(writeKonkDateRangeSearch(draft));
            }}
          />
        }
      />

      <div className="grid gap-3 rounded-xl bb-glass p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Konk">
          <TextSelect
            value={draft.konk}
            onChange={(e) => setDraft({ ...draft, konk: e.target.value })}
          >
            {(konksQuery.data?.items ?? []).map((k) => (
              <option key={k.id} value={k.name}>
                {k.title} ({k.name})
              </option>
            ))}
          </TextSelect>
        </Field>
        <DateRangeFields
          dateFrom={draft.dateFrom}
          dateTo={draft.dateTo}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
        />
      </div>

      {query.data ? (
        <MetricStrip>
          <Metric label="Sales pcs" value={query.data.all.salesPcs} />
          <Metric label="Sales UAH" value={query.data.all.salesUah} />
        </MetricStrip>
      ) : null}

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        isEmpty={pieData.length === 0}
        emptyMessage="No manufacturer sales in range"
        variant="chart"
        onRetry={() => void query.refetch()}
      >
        <PieChartCard data={pieData} />
        <ul className="space-y-1 text-sm">
          {pieData.map((row) => {
            const href = `/statistics/prod?konk=${encodeURIComponent(applied.konk)}&prod=${encodeURIComponent(row.prodName)}&dateFrom=${encodeURIComponent(applied.dateFrom)}&dateTo=${encodeURIComponent(applied.dateTo)}`;
            return (
              <li key={row.prodName}>
                <Link
                  className="text-sky-700 underline"
                  to={href}
                  onMouseEnter={() => {
                    void prefetchKonkProdGroups(queryClient, {
                      konk: applied.konk,
                      prod: row.prodName,
                      dateFrom: applied.dateFrom,
                      dateTo: applied.dateTo,
                    });
                  }}
                >
                  {row.name}: {row.value} pcs
                </Link>
              </li>
            );
          })}
        </ul>
      </QueryState>
    </div>
  );
}
