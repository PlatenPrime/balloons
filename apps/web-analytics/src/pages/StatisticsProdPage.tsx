import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Metric, MetricStrip, PageHeader, QueryState, TableShell, Td, Th } from '@balloons/ui';
import { api } from '../api/client.js';
import { ApplyFiltersButton, ReportRangeFilters } from '../components/ReportFilters.js';
import { reportsQueryOptions } from '../lib/queryDefaults.js';
import { prefetchSkugrDrill } from '../lib/prefetchReports.js';
import { parseReportRangeSearch, writeReportRangeSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

type GroupsResponse = {
  data: Array<{ skugrId: string; title: string; salesPcs: number; salesUah: number }>;
  all: { title: string; salesPcs: number; salesUah: number };
};

export function StatisticsProdPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseReportRangeSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);
  const canQuery = applied.konk.length > 0 && applied.prod.length > 0;

  const query = useQuery({
    queryKey: ['reports', 'konk-prod-groups', applied],
    queryFn: () =>
      api.reportKonkProdGroups({
        konk: applied.konk,
        prod: applied.prod,
        dateFrom: applied.dateFrom,
        dateTo: applied.dateTo,
      }) as Promise<GroupsResponse | null>,
    enabled: canQuery,
    ...reportsQueryOptions,
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Statistics · prod"
        description={`Groups for ${applied.konk} · ${applied.prod}`}
        crumbs={[{ label: 'Statistics', to: '/statistics' }, { label: applied.prod || 'Prod' }]}
        actions={
          <ApplyFiltersButton
            onClick={() => {
              setSearchParams(writeReportRangeSearch(draft));
            }}
          />
        }
      />

      <ReportRangeFilters value={draft} onChange={setDraft} showSkugr={false} />

      {query.data ? (
        <MetricStrip>
          <Metric label="Sales pcs" value={query.data.all.salesPcs} accent="var(--chart-1)" />
          <Metric label="Sales UAH" value={query.data.all.salesUah} accent="var(--chart-2)" />
        </MetricStrip>
      ) : null}

      <QueryState
        isLoading={canQuery && query.isLoading}
        error={query.error}
        isEmpty={!canQuery || !query.data?.data.length}
        emptyMessage={
          canQuery ? 'No skugr groups / null resolve' : 'Select konk and prod, then Apply'
        }
        variant="table"
        {...(canQuery ? { onRetry: () => void query.refetch() } : {})}
      >
        {query.data ? (
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Group</Th>
                <Th>salesPcs</Th>
                <Th>salesUah</Th>
              </tr>
            </thead>
            <tbody>
              {query.data.data.map((row) => {
                const href = `/statistics/skugr?skugrId=${encodeURIComponent(row.skugrId)}&dateFrom=${encodeURIComponent(applied.dateFrom)}&dateTo=${encodeURIComponent(applied.dateTo)}`;
                return (
                  <tr key={row.skugrId} className="border-t border-surface-border/60">
                    <Td>
                      <Link
                        className="text-sky-700 underline"
                        to={href}
                        onMouseEnter={() => {
                          void prefetchSkugrDrill(queryClient, {
                            skugrId: row.skugrId,
                            dateFrom: applied.dateFrom,
                            dateTo: applied.dateTo,
                          });
                        }}
                      >
                        {row.title}
                      </Link>
                    </Td>
                    <Td>{row.salesPcs}</Td>
                    <Td>{row.salesUah}</Td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>
        ) : null}
      </QueryState>
    </div>
  );
}
