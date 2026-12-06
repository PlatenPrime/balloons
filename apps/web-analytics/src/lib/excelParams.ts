import { excelSkuKindSchema } from '@balloons/web-api-client';
import { z } from 'zod';
import { defaultDateFrom, defaultDateTo, DEFAULT_KONK, DEFAULT_PROD } from './urlSearch.js';

export type ExcelKind = z.infer<typeof excelSkuKindSchema>;

export const EXCEL_KINDS = excelSkuKindSchema.options;

export type ExcelKindGroup = 'catalog' | 'one-sku' | 'skugr' | 'konk' | 'selection';

export function excelKindGroup(kind: ExcelKind): ExcelKindGroup {
  switch (kind) {
    case 'sku-catalog-new-since':
    case 'sku-catalog-invalid':
      return 'catalog';
    case 'sku-one-stock':
    case 'sku-one-sales':
      return 'one-sku';
    case 'sku-skugr-stock':
    case 'sku-skugr-sales':
    case 'sku-skugr-skus-share':
      return 'skugr';
    case 'sku-konk-stock':
    case 'sku-konk-sales':
      return 'konk';
    case 'sku-selection-stock':
    case 'sku-selection-sales':
      return 'selection';
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

export type ExcelFormState = {
  since: string;
  konk: string;
  skuId: string;
  skugrId: string;
  skugrIds: string[];
  prod: string;
  dateFrom: string;
  dateTo: string;
  sortBy: 'sales' | 'revenue';
  selectAll: boolean;
  skuIds: string[];
  search: string;
  konkName: string;
  prodName: string;
};

export function defaultFormState(): ExcelFormState {
  return {
    since: defaultDateFrom(),
    konk: DEFAULT_KONK,
    skuId: '',
    skugrId: '',
    skugrIds: [],
    prod: DEFAULT_PROD,
    dateFrom: defaultDateFrom(),
    dateTo: defaultDateTo(),
    sortBy: 'sales',
    selectAll: true,
    skuIds: [],
    search: '',
    konkName: DEFAULT_KONK,
    prodName: '',
  };
}

export function defaultParamsForKind(kind: ExcelKind): Record<string, unknown> {
  return buildParamsForKind(kind, defaultFormState());
}

export function buildParamsForKind(kind: ExcelKind, form: ExcelFormState): Record<string, unknown> {
  switch (kind) {
    case 'sku-catalog-new-since':
      return form.since ? { since: form.since } : {};
    case 'sku-catalog-invalid':
      return { konk: form.konk || 'all' };
    case 'sku-one-stock':
    case 'sku-one-sales':
      return {
        skuId: form.skuId,
        dateFrom: form.dateFrom,
        dateTo: form.dateTo,
      };
    case 'sku-skugr-stock':
    case 'sku-skugr-sales': {
      return {
        skugrId: form.skugrId,
        dateFrom: form.dateFrom,
        dateTo: form.dateTo,
      };
    }
    case 'sku-skugr-skus-share':
      return {
        skugrId: form.skugrId,
        dateFrom: form.dateFrom,
        dateTo: form.dateTo,
        sortBy: form.sortBy,
      };
    case 'sku-konk-stock':
    case 'sku-konk-sales': {
      const params: Record<string, unknown> = {
        konk: form.konk,
        prod: form.prod,
        dateFrom: form.dateFrom,
        dateTo: form.dateTo,
      };
      if (form.skugrIds.length) params.skugrIds = form.skugrIds;
      return params;
    }
    case 'sku-selection-stock':
    case 'sku-selection-sales': {
      const params: Record<string, unknown> = {
        dateFrom: form.dateFrom,
        dateTo: form.dateTo,
      };
      if (form.selectAll) {
        params.selectAll = true;
        if (form.konkName) params.konkName = form.konkName;
        if (form.prodName) params.prodName = form.prodName;
        if (form.search) params.search = form.search;
      } else {
        params.skuIds = form.skuIds;
      }
      return params;
    }
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

/** Whether required catalog fields are set for Create (dates alone are not enough). */
export function excelFormReady(kind: ExcelKind, form: ExcelFormState): boolean {
  const group = excelKindGroup(kind);
  switch (group) {
    case 'catalog':
      return true;
    case 'one-sku':
      return Boolean(form.skuId);
    case 'skugr':
      return Boolean(form.skugrId);
    case 'konk':
      return Boolean(form.konk);
    case 'selection':
      return form.selectAll || form.skuIds.length > 0;
    default: {
      const _exhaustive: never = group;
      return _exhaustive;
    }
  }
}

/** Short operator hint when Create is blocked; null when ready. */
export function excelFormReadyHint(kind: ExcelKind, form: ExcelFormState): string | null {
  if (excelFormReady(kind, form)) return null;
  const group = excelKindGroup(kind);
  switch (group) {
    case 'one-sku':
      return 'Select a SKU before creating.';
    case 'skugr':
      return 'Select a product group before creating.';
    case 'konk':
      return 'Select a competitor before creating.';
    case 'selection':
      return 'Select SKUs or enable “All matching filters”.';
    case 'catalog':
      return null;
    default: {
      const _exhaustive: never = group;
      return _exhaustive;
    }
  }
}

/** Soft warning: selection selectAll with no narrowing filters. */
export function excelSelectionBreadthHint(kind: ExcelKind, form: ExcelFormState): string | null {
  if (excelKindGroup(kind) !== 'selection' || !form.selectAll) return null;
  if (form.konkName || form.prodName || form.search) return null;
  return 'No konk / prod / search — job will cover all SKUs in the date range.';
}

export function excelDownloadFilename(job: {
  kind: string;
  filename?: string | undefined;
}): string {
  return job.filename ?? `${job.kind}.xlsx`;
}
