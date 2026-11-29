import { Button, Field, FilterBar, TextInput, TextSelect } from '@balloons/ui';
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

export function DatePresetButtons({
  onApply,
}: {
  onApply: (range: { dateFrom: string; dateTo: string }) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {PRESETS.map((p) => (
        <Button
          key={p.id}
          type="button"
          variant="secondary"
          className="!px-2 !py-1 text-xs"
          onClick={() => onApply(rangeForPreset(p.id))}
        >
          {p.label}
        </Button>
      ))}
    </div>
  );
}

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
      <Field label="From">
        <TextInput
          type="date"
          value={value.dateFrom}
          onChange={(e) => onChange({ ...value, dateFrom: e.target.value })}
        />
      </Field>
      <Field label="To">
        <TextInput
          type="date"
          value={value.dateTo}
          onChange={(e) => onChange({ ...value, dateTo: e.target.value })}
        />
      </Field>
      <Field label="Range">
        <DatePresetButtons
          onApply={(range) =>
            onChange({ ...value, dateFrom: range.dateFrom, dateTo: range.dateTo })
          }
        />
      </Field>
      {showSkugr ? (
        <Field label="Skugr (optional)">
          <TextSelect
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
      <Field label="From">
        <TextInput
          type="date"
          value={dateFrom}
          onChange={(e) => onChange({ dateFrom: e.target.value })}
        />
      </Field>
      <Field label="To">
        <TextInput
          type="date"
          value={dateTo}
          onChange={(e) => onChange({ dateTo: e.target.value })}
        />
      </Field>
      {showPresets ? (
        <Field label="Range">
          <DatePresetButtons
            onApply={(range) => onChange({ dateFrom: range.dateFrom, dateTo: range.dateTo })}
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
