import { describe, expect, it } from 'vitest';
import {
  mergeKonksWithSession,
  mergeSkusWithSession,
  readComparisonSession,
  sessionFromKonks,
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

  it('merges sku selection from session', () => {
    const session = {
      dateFrom: '2026-07-01',
      dateTo: '2026-07-10',
      selectAll: false,
      skuIds: 'a,b',
      prod: 'sample-prod',
    };
    const params = new URLSearchParams();
    const fromUrl = parseSelectionPieSearch(params);
    const merged = mergeSkusWithSession(fromUrl, params, session);
    expect(merged.dateFrom).toBe('2026-07-01');
    expect(merged.skuIds).toBe('a,b');
    expect(merged.selectAll).toBe(false);
    expect(merged.prodName).toBe('sample-prod');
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
});
