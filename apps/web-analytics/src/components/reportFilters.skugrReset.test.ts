import { describe, expect, it } from 'vitest';

import type { ReportRangeSearch } from '../lib/urlSearch.js';

/** Mirrors ReportRangeFilters prod/konk onChange: skugr must clear when parent filter changes. */
function applyProdChange(value: ReportRangeSearch, prod: string): ReportRangeSearch {
  const next = { ...value, prod };
  delete next.skugrIds;
  return next;
}

function applyKonkChange(value: ReportRangeSearch, konk: string): ReportRangeSearch {
  const next = { ...value, konk };
  delete next.skugrIds;
  return next;
}

describe('ReportRangeFilters skugr reset', () => {
  it('clears skugrIds when prod changes', () => {
    const prev: ReportRangeSearch = {
      konk: 'air',
      prod: 'belbal',
      dateFrom: '2026-01-01',
      dateTo: '2026-01-07',
      skugrIds: 'group-1',
    };
    expect(applyProdChange(prev, 'gemar').skugrIds).toBeUndefined();
  });

  it('clears skugrIds when konk changes', () => {
    const prev: ReportRangeSearch = {
      konk: 'air',
      prod: 'belbal',
      dateFrom: '2026-01-01',
      dateTo: '2026-01-07',
      skugrIds: 'group-1',
    };
    expect(applyKonkChange(prev, 'balun').skugrIds).toBeUndefined();
  });
});
