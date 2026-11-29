import { describe, expect, it } from 'vitest';
import {
  mergeComparisonSession,
  mergeKonksWithSession,
  mergeSkusWithSession,
  readComparisonSession,
  sessionFromKonks,
  sessionFromSkus,
  writeComparisonSession,
} from './comparisonSession.js';
import { parseProdDateRangeSearch, parseSelectionPieSearch } from './urlSearch.js';

function memoryStorage(initial?: Record<string, string>): Storage {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => {
      map.delete(k);
    },
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

describe('comparisonSession', () => {
  it('round-trips session payload', () => {
    const storage = memoryStorage();
    writeComparisonSession(
      { dateFrom: '2026-07-01', dateTo: '2026-07-16', prod: 'sample-prod' },
      storage,
    );
    expect(readComparisonSession(storage)).toEqual({
      dateFrom: '2026-07-01',
      dateTo: '2026-07-16',
      prod: 'sample-prod',
    });
  });

  it('merges session dates when URL omits them', () => {
    const session = {
      dateFrom: '2026-07-01',
      dateTo: '2026-07-10',
      prod: 'air-prod',
      excludeKonks: 'x,y',
    };
    const params = new URLSearchParams('prod=keep-prod');
    const fromUrl = parseProdDateRangeSearch(params);
    expect(mergeKonksWithSession(fromUrl, params, session)).toEqual({
      prod: 'keep-prod',
      dateFrom: '2026-07-01',
      dateTo: '2026-07-10',
      excludeKonks: 'x,y',
    });
  });

  it('merges sku selection from session without reading konks prod', () => {
    const session = {
      dateFrom: '2026-07-01',
      dateTo: '2026-07-10',
      selectAll: false,
      skuIds: 'a,b',
      prod: 'konks-only-prod',
      prodName: 'sku-filter-prod',
    };
    const params = new URLSearchParams();
    const fromUrl = parseSelectionPieSearch(params);
    const merged = mergeSkusWithSession(fromUrl, params, session);
    expect(merged.dateFrom).toBe('2026-07-01');
    expect(merged.skuIds).toBe('a,b');
    expect(merged.selectAll).toBe(false);
    expect(merged.prodName).toBe('sku-filter-prod');
  });

  it('does not fall back prod → prodName', () => {
    const session = {
      dateFrom: '2026-07-01',
      dateTo: '2026-07-10',
      prod: 'konks-prod',
    };
    const merged = mergeSkusWithSession(
      parseSelectionPieSearch(new URLSearchParams()),
      new URLSearchParams(),
      session,
    );
    expect(merged.prodName).toBeUndefined();
  });

  it('builds session from konks applied', () => {
    expect(
      sessionFromKonks({
        prod: 'p',
        dateFrom: '2026-07-14',
        dateTo: '2026-07-16',
        excludeKonks: 'air',
      }),
    ).toEqual({
      prod: 'p',
      dateFrom: '2026-07-14',
      dateTo: '2026-07-16',
      excludeKonks: 'air',
    });
  });

  it('builds session from skus without writing prod', () => {
    expect(
      sessionFromSkus({
        dateFrom: '2026-07-14',
        dateTo: '2026-07-16',
        selectAll: false,
        prodName: 'filter-prod',
        skuIds: 's1',
      }),
    ).toEqual({
      dateFrom: '2026-07-14',
      dateTo: '2026-07-16',
      selectAll: false,
      prodName: 'filter-prod',
      skuIds: 's1',
    });
  });

  it('mergeComparisonSession keeps other-tab fields', () => {
    const merged = mergeComparisonSession(
      { dateFrom: '2026-07-14', dateTo: '2026-07-16', selectAll: true, prodName: 'x' },
      { dateFrom: '2026-07-01', dateTo: '2026-07-10', prod: 'konks-prod', excludeKonks: 'air' },
    );
    expect(merged.prod).toBe('konks-prod');
    expect(merged.excludeKonks).toBe('air');
    expect(merged.prodName).toBe('x');
    expect(merged.dateFrom).toBe('2026-07-14');
  });
});
