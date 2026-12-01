import { describe, expect, it } from 'vitest';
import { buildSlicesDayHref, slicesAppBaseUrl } from './siblingApp.js';

describe('siblingApp (analytics → slices)', () => {
  it('defaults slices base URL', () => {
    expect(slicesAppBaseUrl({})).toBe('http://localhost:5173');
  });

  it('builds day monitor deep link from dateTo', () => {
    const href = buildSlicesDayHref(
      { konk: 'air', dateFrom: '2026-07-14', dateTo: '2026-07-15' },
      {},
    );
    expect(href).toBe('http://localhost:5173/slices?konk=air&day=2026-07-15T00%3A00%3A00.000Z');
  });
});
