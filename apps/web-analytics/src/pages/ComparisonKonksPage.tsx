import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Metric,
  MetricStrip,
  PageHeader,
  PieChartCard,
  QueryState,
  joinMultiValue,
  splitMultiValue,
} from '@balloons/ui';
import { api } from '../api/client.js';
import { KonkMultiPicker, ProdPicker } from '../components/catalog/CatalogPickers.js';
import { ApplyFiltersButton, DateRangeFields } from '../components/ReportFilters.js';
import {
  mergeComparisonSession,
  mergeKonksWithSession,
  readComparisonSession,
  sessionFromKonks,
  writeComparisonSession,
} from '../lib/comparisonSession.js';
import { reportsQueryOptions } from '../lib/queryDefaults.js';
import { mapNamedSalesPie, type SalesPcsRow } from '../lib/reportPies.js';
import { parseProdDateRangeSearch, writeProdDateRangeSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

type ProdKonksPie = {
  data: Record<string, SalesPcsRow>;
  all: SalesPcsRow;
};

export function ComparisonKonksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => {
    const fromUrl = parseProdDateRangeSearch(searchParams);
    return mergeKonksWithSession(fromUrl, searchParams, readComparisonSession());
  }, [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);

  const canQuery = applied.prod.length > 0;

  const query = useQuery({
    queryKey: ['reports', 'prod-konks-pie', applied],
    queryFn: () =>
      api.reportProdKonksPie({
        prod: applied.prod,
        dateFrom: applied.dateFrom,
        dateTo: applied.dateTo,
        ...(applied.excludeKonks ? { excludeKonks: applied.excludeKonks } : {}),
      }) as Promise<ProdKonksPie>,
    enabled: canQuery,
    ...reportsQueryOptions,
  });

  const pieData = mapNamedSalesPie(query.data?.data).map((row) => ({
    name: row.name,
    value: row.value,
  }));

  const excludeSelected = splitMultiValue(draft.excludeKonks);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Comparison · konks"
        description="One manufacturer, split across peer konks. This is a market share view, not a SKU pick."
        actions={
          <ApplyFiltersButton
            onClick={() => {
              writeComparisonSession(mergeComparisonSession(sessionFromKonks(draft)));
              setSearchParams(writeProdDateRangeSearch(draft));
            }}
          />
        }
      />

      <div className="grid gap-3 rounded-xl bb-panel p-4 sm:grid-cols-2 lg:grid-cols-4">
        <ProdPicker value={draft.prod} onChange={(prod) => setDraft({ ...draft, prod })} />
        <DateRangeFields
          dateFrom={draft.dateFrom}
          dateTo={draft.dateTo}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
        />
        <KonkMultiPicker
          label="Exclude konks"
          values={excludeSelected}
          onChange={(next) => {
            const joined = joinMultiValue(next);
            const updated = { ...draft };
            if (joined) updated.excludeKonks = joined;
            else delete updated.excludeKonks;
            setDraft(updated);
          }}
        />
      </div>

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
        emptyMessage={canQuery ? 'No peer konk sales in range' : 'Select a prod, then Apply'}
        variant="chart"
        {...(canQuery ? { onRetry: () => void query.refetch() } : {})}
      >
        <PieChartCard data={pieData} />
      </QueryState>
    </div>
  );
}
