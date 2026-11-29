import { excelSkuKindSchema } from '@balloons/web-api-client';
import { z } from 'zod';
import { DEFAULT_DATE_FROM, DEFAULT_DATE_TO, DEFAULT_KONK, DEFAULT_PROD } from './urlSearch.js';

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
    since: DEFAULT_DATE_FROM,
    konk: DEFAULT_KONK,
    skuId: '',
    skugrId: '',
    skugrIds: [],
    prod: DEFAULT_PROD,
    dateFrom: DEFAULT_DATE_FROM,
    dateTo: DEFAULT_DATE_TO,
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

/** Fill empty skuId for one-sku kinds from catalog default. */
export function withDefaultSkuId(
  kind: ExcelKind,
  params: Record<string, unknown>,
  defaultSkuId: string | undefined,
): Record<string, unknown> {
  if (kind !== 'sku-one-sales' && kind !== 'sku-one-stock') return params;
  if (params.skuId || !defaultSkuId) return params;
  return { ...params, skuId: defaultSkuId };
}

export function excelDownloadFilename(job: {
  kind: string;
  filename?: string | undefined;
}): string {
  return job.filename ?? `${job.kind}.xlsx`;
}
