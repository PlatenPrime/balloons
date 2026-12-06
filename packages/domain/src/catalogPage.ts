export const CATALOG_PAGE_DEFAULT_LIMIT = 20;
export const CATALOG_PAGE_MAX_LIMIT = 100;

export type CatalogPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export type CatalogPage<T> = {
  items: T[];
  pagination: CatalogPagination;
};

export type CatalogListQuery = {
  page?: number;
  limit?: number;
  search?: string;
};

export type ListKonksQuery = CatalogListQuery;
export type ListProdsQuery = CatalogListQuery;

export type ListSkusQuery = CatalogListQuery & {
  konkName?: string;
  prodName?: string;
  isInvalid?: boolean;
};

export type ListSkugrsQuery = CatalogListQuery & {
  konkName?: string;
  prodName?: string;
  isSliced?: boolean;
};

export function normalizeCatalogPage(page?: number): number {
  if (page === undefined || !Number.isFinite(page) || page < 1) return 1;
  return Math.floor(page);
}

export function normalizeCatalogLimit(limit?: number): number {
  if (limit === undefined || !Number.isFinite(limit)) return CATALOG_PAGE_DEFAULT_LIMIT;
  return Math.min(CATALOG_PAGE_MAX_LIMIT, Math.max(1, Math.floor(limit)));
}

export function buildCatalogPagination(
  page: number,
  limit: number,
  total: number,
): CatalogPagination {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: totalPages > 0 && page < totalPages,
    hasPrev: page > 1 && totalPages > 0,
  };
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Walk all pages for engine/report paths that still need the full filtered set. */
export async function collectCatalogPages<T>(
  fetchPage: (page: number, limit: number) => Promise<CatalogPage<T>>,
  limit: number = CATALOG_PAGE_MAX_LIMIT,
): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  for (;;) {
    const result = await fetchPage(page, limit);
    items.push(...result.items);
    if (!result.pagination.hasNext) break;
    page += 1;
  }
  return items;
}
