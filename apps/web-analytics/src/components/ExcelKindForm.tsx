import { Field, TextInput, TextSelect } from '@balloons/ui';
import {
  KonkPicker,
  ProdPicker,
  SkuMultiPicker,
  SkuPicker,
  SkugrMultiPicker,
  SkugrPicker,
} from './catalog/CatalogPickers.js';
import { DateRangeFields } from './ReportFilters.js';
import { excelKindGroup, type ExcelFormState, type ExcelKind } from '../lib/excelParams.js';

export function ExcelKindForm({
  kind,
  value,
  onChange,
}: {
  kind: ExcelKind;
  value: ExcelFormState;
  onChange: (next: ExcelFormState) => void;
}) {
  const group = excelKindGroup(kind);

  if (group === 'catalog') {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {kind === 'sku-catalog-new-since' ? (
          <Field label="Since">
            <TextInput
              type="date"
              value={value.since}
              onChange={(e) => onChange({ ...value, since: e.target.value })}
            />
          </Field>
        ) : (
          <KonkPicker
            value={value.konk === 'all' ? '' : value.konk}
            onChange={(konk) => onChange({ ...value, konk: konk || 'all' })}
          />
        )}
      </div>
    );
  }

  if (group === 'one-sku') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SkuPicker value={value.skuId} onChange={(skuId) => onChange({ ...value, skuId })} />
        <DateRangeFields
          dateFrom={value.dateFrom}
          dateTo={value.dateTo}
          onChange={(patch) => onChange({ ...value, ...patch })}
        />
      </div>
    );
  }

  if (group === 'skugr') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SkugrPicker
          label="Skugr"
          value={value.skugrId}
          requireKonk={false}
          clearOption={null}
          placeholder="Select…"
          onChange={(skugrId) => onChange({ ...value, skugrId })}
        />
        <DateRangeFields
          dateFrom={value.dateFrom}
          dateTo={value.dateTo}
          onChange={(patch) => onChange({ ...value, ...patch })}
        />
        {kind === 'sku-skugr-skus-share' ? (
          <Field label="Sort by">
            <TextSelect
              value={value.sortBy}
              onChange={(e) =>
                onChange({
                  ...value,
                  sortBy: e.target.value === 'revenue' ? 'revenue' : 'sales',
                })
              }
            >
              <option value="sales">sales</option>
              <option value="revenue">revenue</option>
            </TextSelect>
          </Field>
        ) : null}
      </div>
    );
  }

  if (group === 'konk') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <KonkPicker
          value={value.konk}
          onChange={(konk) => onChange({ ...value, konk, skugrIds: [] })}
        />
        <ProdPicker
          value={value.prod}
          onChange={(prod) => onChange({ ...value, prod, skugrIds: [] })}
        />
        <DateRangeFields
          dateFrom={value.dateFrom}
          dateTo={value.dateTo}
          onChange={(patch) => onChange({ ...value, ...patch })}
        />
        <SkugrMultiPicker
          label="Skugrs (optional)"
          values={value.skugrIds}
          konkName={value.konk}
          {...(value.prod ? { prodName: value.prod } : {})}
          onChange={(skugrIds) => onChange({ ...value, skugrIds })}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <DateRangeFields
        dateFrom={value.dateFrom}
        dateTo={value.dateTo}
        onChange={(patch) => onChange({ ...value, ...patch })}
      />
      <Field label="Mode">
        <TextSelect
          value={value.selectAll ? 'all' : 'ids'}
          onChange={(e) => onChange({ ...value, selectAll: e.target.value === 'all', skuIds: [] })}
        >
          <option value="all">All matching filters</option>
          <option value="ids">Selected SKUs</option>
        </TextSelect>
      </Field>
      {value.selectAll ? (
        <>
          <KonkPicker
            label="Konk filter"
            value={value.konkName}
            onChange={(konkName) => onChange({ ...value, konkName })}
          />
          <ProdPicker
            label="Prod filter"
            value={value.prodName}
            onChange={(prodName) => onChange({ ...value, prodName })}
          />
          <Field label="Search">
            <TextInput
              value={value.search}
              onChange={(e) => onChange({ ...value, search: e.target.value })}
            />
          </Field>
        </>
      ) : (
        <SkuMultiPicker
          values={value.skuIds}
          {...(value.konkName ? { konkName: value.konkName } : {})}
          {...(value.prodName ? { prodName: value.prodName } : {})}
          onChange={(skuIds) => onChange({ ...value, skuIds })}
        />
      )}
    </div>
  );
}
