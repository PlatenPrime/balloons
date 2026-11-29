import {
  DEFAULT_DATE_FROM,
  DEFAULT_DATE_TO,
  DEFAULT_PROD,
  type ProdDateRangeSearch,
  type SelectionPieSearch,
} from './urlSearch.js';

export const COMPARISON_SESSION_KEY = 'balloons.web-analytics.comparison';

export type ComparisonSession = {
  dateFrom: string;
  dateTo: string;
  /** Konks tab manufacturer (`prod` query param). */
  prod?: string;
  excludeKonks?: string;
  selectAll?: boolean;
  skuIds?: string;
  search?: string;
  konkName?: string;
  /** SKUs tab optional prod filter — not the same as `prod`. */
  prodName?: string;
};

export function readComparisonSession(
  storage: Pick<Storage, 'getItem'> = sessionStorage,
): ComparisonSession | null {
  try {
    const raw = storage.getItem(COMPARISON_SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    const dateFrom = typeof obj.dateFrom === 'string' ? obj.dateFrom : DEFAULT_DATE_FROM;
    const dateTo = typeof obj.dateTo === 'string' ? obj.dateTo : DEFAULT_DATE_TO;
    const out: ComparisonSession = { dateFrom, dateTo };
    if (typeof obj.prod === 'string') out.prod = obj.prod;
    if (typeof obj.excludeKonks === 'string') out.excludeKonks = obj.excludeKonks;
    if (typeof obj.selectAll === 'boolean') out.selectAll = obj.selectAll;
    if (typeof obj.skuIds === 'string') out.skuIds = obj.skuIds;
    if (typeof obj.search === 'string') out.search = obj.search;
    if (typeof obj.konkName === 'string') out.konkName = obj.konkName;
    if (typeof obj.prodName === 'string') out.prodName = obj.prodName;
    return out;
  } catch {
    return null;
  }
}

export function writeComparisonSession(
  next: ComparisonSession,
  storage: Pick<Storage, 'setItem'> = sessionStorage,
): void {
  storage.setItem(COMPARISON_SESSION_KEY, JSON.stringify(next));
}

/** Merge patch onto existing session so tab-specific fields survive the other tab's Apply. */
export function mergeComparisonSession(
  patch: ComparisonSession,
  existing: ComparisonSession | null = readComparisonSession(),
): ComparisonSession {
  return { ...(existing ?? {}), ...patch };
}

export function mergeKonksWithSession(
  fromUrl: ProdDateRangeSearch,
  params: URLSearchParams,
  session: ComparisonSession | null,
): ProdDateRangeSearch {
  if (!session) return fromUrl;
  const hasDates = params.has('dateFrom') || params.has('dateTo');
  const hasProd = params.has('prod');
  const out: ProdDateRangeSearch = {
    prod: hasProd ? fromUrl.prod : (session.prod ?? fromUrl.prod ?? DEFAULT_PROD),
    dateFrom: hasDates ? fromUrl.dateFrom : session.dateFrom,
    dateTo: hasDates ? fromUrl.dateTo : session.dateTo,
  };
  if (params.has('excludeKonks')) {
    if (fromUrl.excludeKonks) out.excludeKonks = fromUrl.excludeKonks;
  } else if (session.excludeKonks) {
    out.excludeKonks = session.excludeKonks;
  }
  return out;
}

export function mergeSkusWithSession(
  fromUrl: SelectionPieSearch,
  params: URLSearchParams,
  session: ComparisonSession | null,
): SelectionPieSearch {
  if (!session) return fromUrl;
  const hasDates = params.has('dateFrom') || params.has('dateTo');
  const out: SelectionPieSearch = {
    dateFrom: hasDates ? fromUrl.dateFrom : session.dateFrom,
    dateTo: hasDates ? fromUrl.dateTo : session.dateTo,
    selectAll: params.has('selectAll')
      ? fromUrl.selectAll
      : (session.selectAll ?? fromUrl.selectAll),
  };
  if (params.has('skuIds')) {
    if (fromUrl.skuIds) out.skuIds = fromUrl.skuIds;
  } else if (session.skuIds) {
    out.skuIds = session.skuIds;
  }
  if (params.has('search')) {
    if (fromUrl.search) out.search = fromUrl.search;
  } else if (session.search) {
    out.search = session.search;
  }
  if (params.has('konkName')) {
    if (fromUrl.konkName) out.konkName = fromUrl.konkName;
  } else if (session.konkName) {
    out.konkName = session.konkName;
  }
  if (params.has('prodName')) {
    if (fromUrl.prodName) out.prodName = fromUrl.prodName;
  } else if (session.prodName) {
    out.prodName = session.prodName;
  }
  return out;
}

export function sessionFromKonks(applied: ProdDateRangeSearch): ComparisonSession {
  const out: ComparisonSession = {
    dateFrom: applied.dateFrom,
    dateTo: applied.dateTo,
    prod: applied.prod,
  };
  if (applied.excludeKonks) out.excludeKonks = applied.excludeKonks;
  return out;
}

export function sessionFromSkus(applied: SelectionPieSearch): ComparisonSession {
  const out: ComparisonSession = {
    dateFrom: applied.dateFrom,
    dateTo: applied.dateTo,
    selectAll: applied.selectAll,
  };
  if (applied.skuIds) out.skuIds = applied.skuIds;
  if (applied.search) out.search = applied.search;
  if (applied.konkName) out.konkName = applied.konkName;
  if (applied.prodName) out.prodName = applied.prodName;
  return out;
}
