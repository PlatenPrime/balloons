import { Button, DateRangeField, Field, FilterBar, Segmented } from '@balloons/ui';

import { rangeForPreset, type DatePresetId } from '../lib/datePresets.js';
import type { ReportRangeSearch } from '../lib/urlSearch.js';
import { KonkPicker, ProdPicker, SkugrPicker } from './catalog/CatalogPickers.js';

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
  return (
    <FilterBar>
      <KonkPicker
        value={value.konk}
        onChange={(konk) => {
          const next = { ...value, konk };
          delete next.skugrIds;
          onChange(next);
        }}
      />
      <ProdPicker
        value={value.prod}
        onChange={(prod) => {
          const next = { ...value, prod };
          delete next.skugrIds;
          onChange(next);
        }}
      />
      <DateRangeFields
        dateFrom={value.dateFrom}
        dateTo={value.dateTo}
        onChange={(patch) => onChange({ ...value, ...patch })}
      />
      {showSkugr ? (
        <SkugrPicker
          value={value.skugrIds ?? ''}
          konkName={value.konk}
          {...(value.prod ? { prodName: value.prod } : {})}
          onChange={(skugrIds) => {
            const next = { ...value };
            if (skugrIds) next.skugrIds = skugrIds;
            else delete next.skugrIds;
            onChange(next);
          }}
        />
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
