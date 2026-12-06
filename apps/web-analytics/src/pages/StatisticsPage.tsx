import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FilterBar,
  Metric,
  MetricStrip,
  PageHeader,
  PieChartCard,
  QueryState,
  TableShell,
  Td,
  Th,
} from '@balloons/ui';
import { api } from '../api/client.js';
import { KonkPicker } from '../components/catalog/CatalogPickers.js';
import { ApplyFiltersButton, DateRangeFields } from '../components/ReportFilters.js';
import { reportsQueryOptions } from '../lib/queryDefaults.js';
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
  const canQuery = applied.konk.length > 0;

  const query = useQuery({
    queryKey: ['reports', 'manufacturers-pie', applied],
    queryFn: () =>
      api.reportManufacturersPie({
        konk: applied.konk,
        dateFrom: applied.dateFrom,
        dateTo: applied.dateTo,
      }) as Promise<ManufacturersPie>,
    enabled: canQuery,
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
        description="Manufacturer share for one konk. Open a row to drill into the producer."
        crumbs={[{ label: 'Reports', to: '/statistics' }, { label: 'Statistics' }]}
        actions={
          <ApplyFiltersButton
            onClick={() => {
              setSearchParams(writeKonkDateRangeSearch(draft));
            }}
          />
        }
      />

      <FilterBar>
        <KonkPicker value={draft.konk} onChange={(konk) => setDraft({ ...draft, konk })} />
        <DateRangeFields
          dateFrom={draft.dateFrom}
          dateTo={draft.dateTo}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
        />
      </FilterBar>

      {query.data ? (
        <MetricStrip>
          <Metric label="Sales pcs" value={query.data.all.salesPcs} accent="var(--chart-1)" />
          <Metric label="Sales UAH" value={query.data.all.salesUah} accent="var(--chart-2)" />
        </MetricStrip>
      ) : null}

      <QueryState
        isLoading={canQuery && query.isLoading}
        error={query.error}
        isEmpty={!canQuery || pieData.length === 0}
        emptyMessage={canQuery ? 'No manufacturer sales in range' : 'Select a konk, then Apply'}
        variant="chart"
        {...(canQuery ? { onRetry: () => void query.refetch() } : {})}
      >
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <PieChartCard data={pieData} />
          <TableShell label="Manufacturers">
            <thead>
              <tr>
                <Th>Manufacturer</Th>
                <Th>Sales pcs</Th>
              </tr>
            </thead>
            <tbody>
              {[...pieData]
                .sort((a, b) => b.value - a.value)
                .map((row) => {
                  const href = `/statistics/prod?konk=${encodeURIComponent(applied.konk)}&prod=${encodeURIComponent(row.prodName)}&dateFrom=${encodeURIComponent(applied.dateFrom)}&dateTo=${encodeURIComponent(applied.dateTo)}`;
                  return (
                    <tr key={row.prodName}>
                      <Td>
                        <Link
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
                          {row.name}
                        </Link>
                      </Td>
                      <Td numeric>{row.value}</Td>
                    </tr>
                  );
                })}
            </tbody>
          </TableShell>
        </div>
      </QueryState>
    </div>
  );
}
