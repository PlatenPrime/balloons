export const CATALOG_STALE_MS = 5 * 60_000;
export const REPORTS_STALE_MS = 30_000;
export const EXCEL_LIST_STALE_MS = 0;

export const catalogQueryOptions = {
  staleTime: CATALOG_STALE_MS,
} as const;

export const reportsQueryOptions = {
  staleTime: REPORTS_STALE_MS,
} as const;

export const excelListQueryOptions = {
  staleTime: EXCEL_LIST_STALE_MS,
} as const;
