import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Banner,
  Field,
  FilterBar,
  Metric,
  MetricStrip,
  PageHeader,
  QueryState,
  TextInput,
  TextSelect,
} from '@balloons/ui';
import { api } from '../api/client.js';
import { ApplyFiltersButton } from '../components/ReportFilters.js';
import { catalogQueryOptions, reportsQueryOptions } from '../lib/queryDefaults.js';
import { parseSkuByDateSearch, writeSkuByDateSearch } from '../lib/urlSearch.js';
import { useSyncedDraft } from '../lib/useSyncedDraft.js';

type SkuByDate = {
  sales: number;
  revenue: number;
  price: number;
  isDeliveryDay: boolean;
};

export function SkuByDatePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseSkuByDateSearch(searchParams), [searchParams]);
  const [draft, setDraft] = useSyncedDraft(applied);

  const skusQuery = useQuery({
    queryKey: ['catalog', 'skus'],
    queryFn: () => api.listSkus(),
    ...catalogQueryOptions,
  });

  const query = useQuery({
    queryKey: ['reports', 'sku-by-date', applied],
    queryFn: () =>
      api.reportSkuByDate({
        skuId: applied.skuId,
        date: applied.date,
      }) as Promise<SkuByDate | null>,
    enabled: applied.skuId.length > 0 && applied.date.length > 0,
    ...reportsQueryOptions,
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="SKU · by date"
        description={
          applied.skuId
            ? `Single day · ${applied.skuId}`
            : 'Single-day metrics for a competitor SKU'
        }
        crumbs={[{ label: 'Statistics', to: '/statistics' }, { label: 'SKU day' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <ApplyFiltersButton
              onClick={() => {
                setSearchParams(writeSkuByDateSearch(draft));
              }}
            />
          </div>
        }
      />

      <FilterBar>
        <Field label="SKU">
          {skusQuery.data?.items.length ? (
            <TextSelect
              value={draft.skuId}
              onChange={(e) => setDraft({ ...draft, skuId: e.target.value })}
            >
              <option value="">Select…</option>
              {skusQuery.data.items.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.id})
                </option>
              ))}
            </TextSelect>
          ) : (
            <TextInput
              value={draft.skuId}
              onChange={(e) => setDraft({ ...draft, skuId: e.target.value })}
              placeholder="sku id"
            />
          )}
        </Field>
        <Field label="Date">
          <TextInput
            type="date"
            value={draft.date}
            onChange={(e) => setDraft({ ...draft, date: e.target.value })}
          />
        </Field>
      </FilterBar>

      {!applied.skuId ? <Banner tone="warn">Pick a SKU, then Apply.</Banner> : null}

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        isEmpty={query.data == null}
        emptyMessage="No metrics for this day"
        variant="skeleton"
        onRetry={() => void query.refetch()}
      >
        {query.data ? (
          <MetricStrip>
            <Metric label="Sales pcs" value={query.data.sales} accent="var(--chart-1)" />
            <Metric label="Revenue" value={query.data.revenue} accent="var(--chart-2)" />
            <Metric label="Price" value={query.data.price} accent="var(--chart-3)" />
            <Metric
              label="Delivery day"
              value={query.data.isDeliveryDay ? 'yes' : 'no'}
              accent="var(--chart-6)"
            />
          </MetricStrip>
        ) : null}
      </QueryState>
    </div>
  );
}
