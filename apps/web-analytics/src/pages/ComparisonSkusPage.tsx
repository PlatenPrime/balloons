import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Banner,
  Field,
  Metric,
  MetricStrip,
  PageHeader,
  PieChartCard,
  QueryState,
  TableShell,
  Td,
  TextInput,
  TextSelect,
  Th,
  joinMultiValue,
  splitMultiValue,
} from '@balloons/ui';
import { api } from '../api/client.js';
import { KonkPicker, ProdPicker, SkuMultiPicker } from '../components/catalog/CatalogPickers.js';
import { ApplyFiltersButton, DateRangeFields } from '../components/ReportFilters.js';
import {
  mergeComparisonSession,
  mergeSkusWithSession,
  readComparisonSession,
  sessionFromSkus,
  writeComparisonSession,
} from '../lib/comparisonSession.js';
import { reportsQueryOptions } from '../lib/queryDefaults.js';
import {
  buildSelectionPieQuery,
  canQuerySelectionPie,
  mapSelectionPie,
  type SelectionPieRow,
} from '../lib/reportPies.js';
import { parseSelectionPieSearch, writeSelectionPieSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

type SelectionPie = {
  data: Record<string, SelectionPieRow>;
  all: { title: string; salesPcs: number; salesUah: number };
};

export function ComparisonSkusPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => {
    const fromUrl = parseSelectionPieSearch(searchParams);
    return mergeSkusWithSession(fromUrl, searchParams, readComparisonSession());
  }, [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);

  const canQuery = canQuerySelectionPie(applied);

  const query = useQuery({
    queryKey: ['reports', 'selection-pie', applied],
    queryFn: () => api.reportSelectionPie(buildSelectionPieQuery(applied)) as Promise<SelectionPie>,
    enabled: canQuery,
    ...reportsQueryOptions,
  });

  const rows = mapSelectionPie(query.data?.data);
  const pieData = rows.map((r) => ({ name: r.pieName, value: r.pieValue }));
  const selectedSkuIds = splitMultiValue(draft.skuIds);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Comparison · skus"
        description="A hand-picked set of competitor SKUs. Share is calculated only for the selection."
        actions={
          <ApplyFiltersButton
            onClick={() => {
              writeComparisonSession(mergeComparisonSession(sessionFromSkus(draft)));
              setSearchParams(writeSelectionPieSearch(draft));
            }}
          />
        }
      />

      <div className="grid gap-3 rounded-xl bb-panel p-4 sm:grid-cols-2 lg:grid-cols-3">
        <DateRangeFields
          dateFrom={draft.dateFrom}
          dateTo={draft.dateTo}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
        />
        <Field label="Mode">
          <TextSelect
            value={draft.selectAll ? 'all' : 'ids'}
            onChange={(e) => {
              const selectAll = e.target.value === 'all';
              const next = { ...draft, selectAll };
              if (selectAll) delete next.skuIds;
              setDraft(next);
            }}
          >
            <option value="all">All matching filters</option>
            <option value="ids">Selected SKUs</option>
          </TextSelect>
        </Field>
        {!draft.selectAll ? (
          <SkuMultiPicker
            values={selectedSkuIds}
            {...(draft.konkName ? { konkName: draft.konkName } : {})}
            {...(draft.prodName ? { prodName: draft.prodName } : {})}
            onChange={(next) => {
              const joined = joinMultiValue(next);
              const updated = { ...draft };
              if (joined) updated.skuIds = joined;
              else delete updated.skuIds;
              setDraft(updated);
            }}
          />
        ) : null}
        <KonkPicker
          label="Konk filter"
          value={draft.konkName ?? ''}
          onChange={(konkName) => {
            const next = { ...draft };
            if (konkName) next.konkName = konkName;
            else delete next.konkName;
            setDraft(next);
          }}
        />
        <ProdPicker
          label="Prod filter"
          value={draft.prodName ?? ''}
          onChange={(prodName) => {
            const next = { ...draft };
            if (prodName) next.prodName = prodName;
            else delete next.prodName;
            setDraft(next);
          }}
        />
        <Field label="Search">
          <TextInput
            value={draft.search ?? ''}
            onChange={(e) => {
              const search = e.target.value;
              const next = { ...draft };
              if (search) next.search = search;
              else delete next.search;
              setDraft(next);
            }}
          />
        </Field>
      </div>

      {!canQuery ? (
        <Banner tone="warn">Enable “All matching” or select SKUs, then Apply.</Banner>
      ) : null}

      {query.data ? (
        <MetricStrip>
          <Metric label="Sales pcs" value={query.data.all.salesPcs} accent="var(--chart-1)" />
          <Metric label="Sales UAH" value={query.data.all.salesUah} accent="var(--chart-2)" />
        </MetricStrip>
      ) : null}

      <QueryState
        isLoading={canQuery && query.isLoading}
        error={query.error}
        isEmpty={!canQuery || rows.length === 0}
        emptyMessage={canQuery ? 'No sales for selection' : 'Configure selection, then Apply'}
        variant="chart"
        {...(canQuery ? { onRetry: () => void query.refetch() } : {})}
      >
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <PieChartCard data={pieData} />
          <TableShell>
            <thead>
              <tr>
                <Th>Title</Th>
                <Th>pcs</Th>
                <Th>UAH</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.skuId}>
                  <Td>{row.pieName}</Td>
                  <Td>{row.salesPcs}</Td>
                  <Td>{row.salesUah}</Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </div>
      </QueryState>
    </div>
  );
}
