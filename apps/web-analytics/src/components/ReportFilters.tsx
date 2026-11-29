import { Button, DateRangeField, Field, FilterBar, Segmented, TextSelect } from '@balloons/ui';
import { useQuery } from '@tanstack/react-query';

import { api } from '../api/client.js';
import { rangeForPreset, type DatePresetId } from '../lib/datePresets.js';
import { catalogQueryOptions } from '../lib/queryDefaults.js';
import type { ReportRangeSearch } from '../lib/urlSearch.js';

const PRESETS: Array<{ id: DatePresetId; label: string }> = [
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
  { id: 'mtd', label: 'MTD' },
];

export function ReportRangeFilters({
  value,
  onChange,
  showSkugr = true,
}: {
  value: ReportRangeSearch;
  onChange: (next: ReportRangeSearch) => void;
  showSkugr?: boolean;
}) {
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
  const skugrsQuery = useQuery({
    queryKey: ['catalog', 'skugrs', value.konk],
    queryFn: () => api.listSkugrs({ konkName: value.konk }),
    enabled: showSkugr,
    ...catalogQueryOptions,
  });

  return (
    <FilterBar>
      <Field label="Konk">
        <TextSelect
          aria-label="Konk"
          value={value.konk}
          onChange={(e) => onChange({ ...value, konk: e.target.value })}
        >
          {(konksQuery.data?.items ?? []).map((k) => (
            <option key={k.id} value={k.name}>
              {k.title} ({k.name})
            </option>
          ))}
          {!konksQuery.data?.items.some((k) => k.name === value.konk) ? (
            <option value={value.konk}>{value.konk}</option>
          ) : null}
        </TextSelect>
      </Field>
      <Field label="Prod">
        <TextSelect
          aria-label="Prod"
          value={value.prod}
          onChange={(e) => onChange({ ...value, prod: e.target.value })}
        >
          {(prodsQuery.data?.items ?? []).map((p) => (
            <option key={p.id} value={p.name}>
              {p.title} ({p.name})
            </option>
          ))}
          {!prodsQuery.data?.items.some((p) => p.name === value.prod) ? (
            <option value={value.prod}>{value.prod}</option>
          ) : null}
        </TextSelect>
      </Field>
      <DateRangeFields
        dateFrom={value.dateFrom}
        dateTo={value.dateTo}
        onChange={(patch) => onChange({ ...value, ...patch })}
      />
      {showSkugr ? (
        <Field label="Skugr (optional)">
          <TextSelect
            aria-label="Skugr"
            value={value.skugrIds ?? ''}
            onChange={(e) => {
              const skugrIds = e.target.value;
              const next = { ...value };
              if (skugrIds) next.skugrIds = skugrIds;
              else delete next.skugrIds;
              onChange(next);
            }}
          >
            <option value="">All (rollup)</option>
            {(skugrsQuery.data?.items ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </TextSelect>
        </Field>
      ) : null}
    </FilterBar>
  );
}

export function DateRangeFields({
  dateFrom,
  dateTo,
  onChange,
  showPresets = true,
}: {
  dateFrom: string;
  dateTo: string;
  onChange: (patch: { dateFrom?: string; dateTo?: string }) => void;
  showPresets?: boolean;
}) {
  return (
    <>
      <DateRangeField
        start={dateFrom}
        end={dateTo}
        onChange={(range) => onChange({ dateFrom: range.start, dateTo: range.end })}
      />
      {showPresets ? (
        <Field label="Presets">
          <Segmented
            options={PRESETS}
            onSelect={(id) => onChange(rangeForPreset(id as DatePresetId))}
          />
        </Field>
      ) : null}
    </>
  );
}

export function ApplyFiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="primary" onClick={onClick}>
      Apply
    </Button>
  );
}
