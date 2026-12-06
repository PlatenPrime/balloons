import { rangeForPreset } from './datePresets.js';

/** Empty until the operator picks a value — only the date window is defaulted. */
export const DEFAULT_KONK = '';
export const DEFAULT_PROD = '';

/** Default report window: last 7 days inclusive ending at `today` (local). */
export function defaultDateRange(today: Date = new Date()): {
  dateFrom: string;
  dateTo: string;
} {
  return rangeForPreset('7d', today);
}

/** Lazy start of the default 7d window (recomputed on each call). */
export function defaultDateFrom(today: Date = new Date()): string {
  return defaultDateRange(today).dateFrom;
}

/** Lazy end of the default 7d window (recomputed on each call). */
export function defaultDateTo(today: Date = new Date()): string {
  return defaultDateRange(today).dateTo;
}

export function readSearchParam(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  if (value === null || value === '') return undefined;
  return value;
}

export type ReportRangeSearch = {
  konk: string;
  prod: string;
  dateFrom: string;
  dateTo: string;
  skugrIds?: string;
};

export function parseReportRangeSearch(params: URLSearchParams): ReportRangeSearch {
  const out: ReportRangeSearch = {
    konk: readSearchParam(params, 'konk') ?? DEFAULT_KONK,
    prod: readSearchParam(params, 'prod') ?? DEFAULT_PROD,
    dateFrom: readSearchParam(params, 'dateFrom') ?? defaultDateFrom(),
    dateTo: readSearchParam(params, 'dateTo') ?? defaultDateTo(),
  };
  const skugrIds = readSearchParam(params, 'skugrIds');
  if (skugrIds !== undefined) out.skugrIds = skugrIds;
  return out;
}

export function writeReportRangeSearch(next: ReportRangeSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (next.konk) params.set('konk', next.konk);
  if (next.prod) params.set('prod', next.prod);
  params.set('dateFrom', next.dateFrom);
  params.set('dateTo', next.dateTo);
  if (next.skugrIds) params.set('skugrIds', next.skugrIds);
  return params;
}

export function patchReportRangeSearch(
  current: ReportRangeSearch,
  patch: {
    konk?: string | null;
    prod?: string | null;
    dateFrom?: string | null;
    dateTo?: string | null;
    skugrIds?: string | null;
  },
): ReportRangeSearch {
  const next: ReportRangeSearch = {
    konk: patch.konk === null ? DEFAULT_KONK : (patch.konk ?? current.konk),
    prod: patch.prod === null ? DEFAULT_PROD : (patch.prod ?? current.prod),
    dateFrom: patch.dateFrom === null ? defaultDateFrom() : (patch.dateFrom ?? current.dateFrom),
    dateTo: patch.dateTo === null ? defaultDateTo() : (patch.dateTo ?? current.dateTo),
  };
  const skugrIds = patch.skugrIds === null ? undefined : (patch.skugrIds ?? current.skugrIds);
  if (skugrIds !== undefined) next.skugrIds = skugrIds;
  return next;
}

export type KonkDateRangeSearch = {
  konk: string;
  dateFrom: string;
  dateTo: string;
};

export function parseKonkDateRangeSearch(params: URLSearchParams): KonkDateRangeSearch {
  return {
    konk: readSearchParam(params, 'konk') ?? DEFAULT_KONK,
    dateFrom: readSearchParam(params, 'dateFrom') ?? defaultDateFrom(),
    dateTo: readSearchParam(params, 'dateTo') ?? defaultDateTo(),
  };
}

export function writeKonkDateRangeSearch(next: KonkDateRangeSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (next.konk) params.set('konk', next.konk);
  params.set('dateFrom', next.dateFrom);
  params.set('dateTo', next.dateTo);
  return params;
}

export type ProdDateRangeSearch = {
  prod: string;
  dateFrom: string;
  dateTo: string;
  excludeKonks?: string;
};

export function parseProdDateRangeSearch(params: URLSearchParams): ProdDateRangeSearch {
  const out: ProdDateRangeSearch = {
    prod: readSearchParam(params, 'prod') ?? DEFAULT_PROD,
    dateFrom: readSearchParam(params, 'dateFrom') ?? defaultDateFrom(),
    dateTo: readSearchParam(params, 'dateTo') ?? defaultDateTo(),
  };
  const excludeKonks = readSearchParam(params, 'excludeKonks');
  if (excludeKonks !== undefined) out.excludeKonks = excludeKonks;
  return out;
}

export function writeProdDateRangeSearch(next: ProdDateRangeSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (next.prod) params.set('prod', next.prod);
  params.set('dateFrom', next.dateFrom);
  params.set('dateTo', next.dateTo);
  if (next.excludeKonks) params.set('excludeKonks', next.excludeKonks);
  return params;
}

export type SkugrDrillSearch = {
  skugrId: string;
  dateFrom: string;
  dateTo: string;
};

export function parseSkugrDrillSearch(params: URLSearchParams): SkugrDrillSearch {
  return {
    skugrId: readSearchParam(params, 'skugrId') ?? '',
    dateFrom: readSearchParam(params, 'dateFrom') ?? defaultDateFrom(),
    dateTo: readSearchParam(params, 'dateTo') ?? defaultDateTo(),
  };
}

export function writeSkugrDrillSearch(next: SkugrDrillSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (next.skugrId) params.set('skugrId', next.skugrId);
  params.set('dateFrom', next.dateFrom);
  params.set('dateTo', next.dateTo);
  return params;
}

export type SelectionPieSearch = {
  dateFrom: string;
  dateTo: string;
  selectAll: boolean;
  skuIds?: string;
  search?: string;
  konkName?: string;
  prodName?: string;
};

export function parseSelectionPieSearch(params: URLSearchParams): SelectionPieSearch {
  const out: SelectionPieSearch = {
    dateFrom: readSearchParam(params, 'dateFrom') ?? defaultDateFrom(),
    dateTo: readSearchParam(params, 'dateTo') ?? defaultDateTo(),
    selectAll: readSearchParam(params, 'selectAll') === 'true',
  };
  const skuIds = readSearchParam(params, 'skuIds');
  if (skuIds !== undefined) out.skuIds = skuIds;
  const search = readSearchParam(params, 'search');
  if (search !== undefined) out.search = search;
  const konkName = readSearchParam(params, 'konkName');
  if (konkName !== undefined) out.konkName = konkName;
  const prodName = readSearchParam(params, 'prodName');
  if (prodName !== undefined) out.prodName = prodName;
  return out;
}

export function writeSelectionPieSearch(next: SelectionPieSearch): URLSearchParams {
  const params = new URLSearchParams();
  params.set('dateFrom', next.dateFrom);
  params.set('dateTo', next.dateTo);
  if (next.selectAll) params.set('selectAll', 'true');
  if (next.skuIds) params.set('skuIds', next.skuIds);
  if (next.search) params.set('search', next.search);
  if (next.konkName) params.set('konkName', next.konkName);
  if (next.prodName) params.set('prodName', next.prodName);
  return params;
}

export type SkuByDateSearch = {
  skuId: string;
  date: string;
};

export function parseSkuByDateSearch(params: URLSearchParams): SkuByDateSearch {
  return {
    skuId: readSearchParam(params, 'skuId') ?? '',
    date: readSearchParam(params, 'date') ?? defaultDateFrom(),
  };
}

export function writeSkuByDateSearch(next: SkuByDateSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (next.skuId) params.set('skuId', next.skuId);
  params.set('date', next.date);
  return params;
}

export type SkuRangeSearch = {
  skuId: string;
  dateFrom: string;
  dateTo: string;
};

export function parseSkuRangeSearch(params: URLSearchParams): SkuRangeSearch {
  return {
    skuId: readSearchParam(params, 'skuId') ?? '',
    dateFrom: readSearchParam(params, 'dateFrom') ?? defaultDateFrom(),
    dateTo: readSearchParam(params, 'dateTo') ?? defaultDateTo(),
  };
}

export function writeSkuRangeSearch(next: SkuRangeSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (next.skuId) params.set('skuId', next.skuId);
  params.set('dateFrom', next.dateFrom);
  params.set('dateTo', next.dateTo);
  return params;
}
