import { Field, MultiSelect, TextInput, TextSelect } from '@balloons/ui';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client.js';
import { DateRangeFields } from './ReportFilters.js';
import { excelKindGroup, type ExcelFormState, type ExcelKind } from '../lib/excelParams.js';
import { catalogQueryOptions } from '../lib/queryDefaults.js';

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
    queryKey: ['catalog', 'skus', value.konkName],
    queryFn: () => api.listSkus(value.konkName ? { konkName: value.konkName } : undefined),
    enabled: group === 'one-sku' || group === 'selection',
    ...catalogQueryOptions,
  });
  const skugrsQuery = useQuery({
    queryKey: ['catalog', 'skugrs', value.konk],
    queryFn: () => api.listSkugrs(value.konk ? { konkName: value.konk } : undefined),
    enabled: group === 'skugr' || group === 'konk',
    ...catalogQueryOptions,
  });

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
          <Field label="Konk">
            <TextSelect
              value={value.konk}
              onChange={(e) => onChange({ ...value, konk: e.target.value })}
            >
              <option value="all">all</option>
              {(konksQuery.data?.items ?? []).map((k) => (
                <option key={k.id} value={k.name}>
                  {k.title} ({k.name})
                </option>
              ))}
            </TextSelect>
          </Field>
        )}
      </div>
    );
  }

  if (group === 'one-sku') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="SKU">
          <TextSelect
            value={value.skuId}
            onChange={(e) => onChange({ ...value, skuId: e.target.value })}
          >
            <option value="">Select…</option>
            {(skusQuery.data?.items ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </TextSelect>
        </Field>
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
        <Field label="Skugr">
          <TextSelect
            value={value.skugrId}
            onChange={(e) => onChange({ ...value, skugrId: e.target.value })}
          >
            <option value="">Select…</option>
            {(skugrsQuery.data?.items ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </TextSelect>
        </Field>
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
          </TextSelect>
        </Field>
        <DateRangeFields
          dateFrom={value.dateFrom}
          dateTo={value.dateTo}
          onChange={(patch) => onChange({ ...value, ...patch })}
        />
        <Field label="Skugrs (optional)" hint="Hold Ctrl/Cmd to multi-select">
          <MultiSelect
            options={(skugrsQuery.data?.items ?? []).map((g) => ({
              value: g.id,
              label: g.title,
            }))}
            value={value.skugrIds}
            onChange={(skugrIds) => onChange({ ...value, skugrIds })}
          />
        </Field>
      </div>
    );
  }

  // selection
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
          <Field label="Konk filter">
            <TextSelect
              value={value.konkName}
              onChange={(e) => onChange({ ...value, konkName: e.target.value })}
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
              value={value.prodName}
              onChange={(e) => onChange({ ...value, prodName: e.target.value })}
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
              value={value.search}
              onChange={(e) => onChange({ ...value, search: e.target.value })}
            />
          </Field>
        </>
      ) : (
        <Field label="SKUs" hint="Hold Ctrl/Cmd to multi-select">
          <MultiSelect
            options={(skusQuery.data?.items ?? []).map((s) => ({
              value: s.id,
              label: `${s.title} (${s.id})`,
            }))}
            value={value.skuIds}
            onChange={(skuIds) => onChange({ ...value, skuIds })}
          />
        </Field>
      )}
    </div>
  );
}
