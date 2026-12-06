export const DEFAULT_SLICE_KONK = 'air';
export const DEFAULT_SLICE_DAY = '2026-07-15T00:00:00.000Z';

export function readSearchParam(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  if (value === null || value === '') return undefined;
  return value;
}

export function readBoolSearchParam(params: URLSearchParams, key: string): boolean | undefined {
  const raw = readSearchParam(params, key);
  if (raw === undefined) return undefined;
  if (raw === 'true' || raw === '1') return true;
  if (raw === 'false' || raw === '0') return false;
  return undefined;
}

export type SlicesSearch = {
  konk: string;
  day: string;
};

export function parseSlicesSearch(params: URLSearchParams): SlicesSearch {
  return {
    konk: readSearchParam(params, 'konk') ?? DEFAULT_SLICE_KONK,
    day: readSearchParam(params, 'day') ?? DEFAULT_SLICE_DAY,
  };
}

export function writeSlicesSearch(next: SlicesSearch): URLSearchParams {
  const params = new URLSearchParams();
  params.set('konk', next.konk);
  params.set('day', next.day);
  return params;
}

/** `YYYY-MM-DD` for `<input type="date">` from wire day. */
export function wireDayToDateInput(wire: string): string {
  return wire.slice(0, 10);
}

/** Wire slice day from date input. */
export function dateInputToWireDay(ymd: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return `${ymd}T00:00:00.000Z`;
  return ymd;
}

export type JobsSearch = {
  kind?: string;
  konk?: string;
};

export function parseJobsSearch(params: URLSearchParams): JobsSearch {
  const out: JobsSearch = {};
  const kind = readSearchParam(params, 'kind');
  const konk = readSearchParam(params, 'konk');
  if (kind !== undefined) out.kind = kind;
  if (konk !== undefined) out.konk = konk;
  return out;
}

export function writeJobsSearch(next: JobsSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (next.kind) params.set('kind', next.kind);
  if (next.konk) params.set('konk', next.konk);
  return params;
}

export type CorrectionsSearch = {
  konk: string;
  productIds: string;
  dateFrom: string;
  dateTo: string;
  stockMin?: string;
  stockMax?: string;
  normalMax?: string;
};

export function parseCorrectionsSearch(params: URLSearchParams): CorrectionsSearch {
  const out: CorrectionsSearch = {
    konk: readSearchParam(params, 'konk') ?? DEFAULT_SLICE_KONK,
    productIds: readSearchParam(params, 'productIds') ?? '',
    dateFrom: readSearchParam(params, 'dateFrom') ?? DEFAULT_SLICE_DAY,
    dateTo: readSearchParam(params, 'dateTo') ?? DEFAULT_SLICE_DAY,
  };
  const stockMin = readSearchParam(params, 'stockMin');
  const stockMax = readSearchParam(params, 'stockMax');
  const normalMax = readSearchParam(params, 'normalMax');
  if (stockMin !== undefined) out.stockMin = stockMin;
  if (stockMax !== undefined) out.stockMax = stockMax;
  if (normalMax !== undefined) out.normalMax = normalMax;
  return out;
}

export function writeCorrectionsSearch(next: CorrectionsSearch): URLSearchParams {
  const params = new URLSearchParams();
  params.set('konk', next.konk);
  if (next.productIds) params.set('productIds', next.productIds);
  params.set('dateFrom', next.dateFrom);
  params.set('dateTo', next.dateTo);
  if (next.stockMin) params.set('stockMin', next.stockMin);
  if (next.stockMax) params.set('stockMax', next.stockMax);
  if (next.normalMax) params.set('normalMax', next.normalMax);
  return params;
}

export function buildCorrectionsHref(
  path: '/pack-flips' | '/band-spike' | '/stock-bands',
  next: Partial<CorrectionsSearch> & Pick<CorrectionsSearch, 'konk'>,
): string {
  const dateFrom = next.dateFrom ?? DEFAULT_SLICE_DAY;
  const full: CorrectionsSearch = {
    konk: next.konk,
    productIds: next.productIds ?? '',
    dateFrom,
    // When dateTo is omitted, mirror the resolved dateFrom (not a second independent default).
    dateTo: next.dateTo ?? dateFrom,
  };
  if (next.stockMin) full.stockMin = next.stockMin;
  if (next.stockMax) full.stockMax = next.stockMax;
  if (next.normalMax) full.normalMax = next.normalMax;
  const qs = writeCorrectionsSearch(full).toString();
  return qs ? `${path}?${qs}` : path;
}

export const DEFAULT_CATALOG_PAGE = 1;
export const DEFAULT_CATALOG_LIMIT = 20;

export type CatalogListSearch = {
  page: number;
  limit: number;
  search?: string;
  konkName?: string;
  prodName?: string;
  isInvalid?: boolean;
  isSliced?: boolean;
};

function readPositiveInt(params: URLSearchParams, key: string, fallback: number): number {
  const raw = readSearchParam(params, key);
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.floor(n);
}

export function parseCatalogListSearch(params: URLSearchParams): CatalogListSearch {
  const out: CatalogListSearch = {
    page: readPositiveInt(params, 'page', DEFAULT_CATALOG_PAGE),
    limit: Math.min(100, readPositiveInt(params, 'limit', DEFAULT_CATALOG_LIMIT)),
  };
  const search = readSearchParam(params, 'search');
  if (search !== undefined) out.search = search;
  const konkName = readSearchParam(params, 'konkName');
  if (konkName !== undefined) out.konkName = konkName;
  const prodName = readSearchParam(params, 'prodName');
  if (prodName !== undefined) out.prodName = prodName;
  const isInvalid = readBoolSearchParam(params, 'isInvalid');
  if (isInvalid !== undefined) out.isInvalid = isInvalid;
  const isSliced = readBoolSearchParam(params, 'isSliced');
  if (isSliced !== undefined) out.isSliced = isSliced;
  return out;
}

export function writeCatalogListSearch(next: CatalogListSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (next.page !== DEFAULT_CATALOG_PAGE) params.set('page', String(next.page));
  if (next.limit !== DEFAULT_CATALOG_LIMIT) params.set('limit', String(next.limit));
  if (next.search) params.set('search', next.search);
  if (next.konkName) params.set('konkName', next.konkName);
  if (next.prodName) params.set('prodName', next.prodName);
  if (next.isInvalid !== undefined) params.set('isInvalid', String(next.isInvalid));
  if (next.isSliced !== undefined) params.set('isSliced', String(next.isSliced));
  return params;
}

/** Patch catalog list filters without writing explicit `undefined` keys (EOPT-safe). */
export function patchCatalogListSearch(
  current: CatalogListSearch,
  patch: {
    page?: number | null;
    limit?: number | null;
    search?: string | null;
    konkName?: string | null;
    prodName?: string | null;
    isInvalid?: boolean | null;
    isSliced?: boolean | null;
  },
): CatalogListSearch {
  const next: CatalogListSearch = {
    page: patch.page === null ? DEFAULT_CATALOG_PAGE : (patch.page ?? current.page),
    limit: patch.limit === null ? DEFAULT_CATALOG_LIMIT : (patch.limit ?? current.limit),
  };
  const search = patch.search === null ? undefined : (patch.search ?? current.search);
  const konkName = patch.konkName === null ? undefined : (patch.konkName ?? current.konkName);
  const prodName = patch.prodName === null ? undefined : (patch.prodName ?? current.prodName);
  const isInvalid = patch.isInvalid === null ? undefined : (patch.isInvalid ?? current.isInvalid);
  const isSliced = patch.isSliced === null ? undefined : (patch.isSliced ?? current.isSliced);
  if (search !== undefined) next.search = search;
  if (konkName !== undefined) next.konkName = konkName;
  if (prodName !== undefined) next.prodName = prodName;
  if (isInvalid !== undefined) next.isInvalid = isInvalid;
  if (isSliced !== undefined) next.isSliced = isSliced;

  const filterChanged =
    patch.search !== undefined ||
    patch.konkName !== undefined ||
    patch.prodName !== undefined ||
    patch.isInvalid !== undefined ||
    patch.isSliced !== undefined;
  if (filterChanged && patch.page === undefined) next.page = DEFAULT_CATALOG_PAGE;

  return next;
}
