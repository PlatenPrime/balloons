import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Banner,
  Field,
  Metric,
  MetricStrip,
  MultiSelect,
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
import { ApplyFiltersButton, DateRangeFields } from '../components/ReportFilters.js';
import {
  mergeComparisonSession,
  mergeSkusWithSession,
  readComparisonSession,
  sessionFromSkus,
  writeComparisonSession,
} from '../lib/comparisonSession.js';
import { catalogQueryOptions, reportsQueryOptions } from '../lib/queryDefaults.js';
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

  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks'],
    queryFn: () => api.listKonks(),
    ...catalogQueryOptions,
  });
  const prodsQuery = useQuery({
    queryKey: ['catalog', 'prods'],
    queryFn: () => api.listProds(),
    ...catalogQueryOptions,
  });
  const skusQuery = useQuery({
    queryKey: ['catalog', 'skus', draft.konkName],
    queryFn: () =>
      api.listSkus({
        ...(draft.konkName ? { konkName: draft.konkName } : {}),
      }),
    ...catalogQueryOptions,
  });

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

  const skuOptions = (skusQuery.data?.items ?? [])
    .filter((s) => {
      if (draft.prodName && s.prodName && s.prodName !== draft.prodName) return false;
      if (draft.search) {
        const q = draft.search.toLowerCase();
        return s.title.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
      }
      return true;
    })
    .map((s) => ({ value: s.id, label: `${s.title} (${s.id})` }));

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
          <Field label="SKUs">
            <MultiSelect
              options={skuOptions}
              value={selectedSkuIds}
              onChange={(next) => {
                const joined = joinMultiValue(next);
                const updated = { ...draft };
                if (joined) updated.skuIds = joined;
                else delete updated.skuIds;
                setDraft(updated);
              }}
              emptyLabel="No SKUs for current filters"
            />
          </Field>
        ) : null}
        <Field label="Konk filter">
          <TextSelect
            value={draft.konkName ?? ''}
            onChange={(e) => {
              const konkName = e.target.value;
              const next = { ...draft };
              if (konkName) next.konkName = konkName;
              else delete next.konkName;
              setDraft(next);
            }}
          >
            <option value="">Any</option>
            {(konksQuery.data?.items ?? []).map((k) => (
              <option key={k.id} value={k.name}>
                {k.name}
              </option>
            ))}
          </TextSelect>
        </Field>
        <Field label="Prod filter">
          <TextSelect
            value={draft.prodName ?? ''}
            onChange={(e) => {
              const prodName = e.target.value;
              const next = { ...draft };
              if (prodName) next.prodName = prodName;
              else delete next.prodName;
              setDraft(next);
            }}
          >
            <option value="">Any</option>
            {(prodsQuery.data?.items ?? []).map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </TextSelect>
        </Field>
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
        isLoading={query.isLoading}
        error={query.error}
        isEmpty={rows.length === 0}
        emptyMessage="No selection totals"
        variant="chart"
        onRetry={() => void query.refetch()}
      >
        <PieChartCard data={pieData} />
        <TableShell>
          <thead className="border-b border-surface-border bg-foreground/5">
            <tr>
              <Th>SKU</Th>
              <Th>salesPcs</Th>
              <Th>sharePcs</Th>
              <Th>salesUah</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.skuId} className="border-t border-surface-border/60">
                <Td>{row.title}</Td>
                <Td>{row.salesPcs}</Td>
                <Td>{(row.sharePcs * 100).toFixed(1)}%</Td>
                <Td>{row.salesUah}</Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      </QueryState>
    </div>
  );
}
