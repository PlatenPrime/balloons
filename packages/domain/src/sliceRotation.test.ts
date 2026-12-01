import { describe, expect, it } from 'vitest';
import {
  filterProductsForSliceRotation,
  getProductRotationBucket,
  getSliceRotationDayIndex,
  isProductDueForSliceRotation,
  resolveSliceRotationConfig,
  stableStringBucket,
} from './sliceRotation.js';

describe('stableStringBucket', () => {
  it('is stable and in range', () => {
    const a = stableStringBucket('air-123', 7);
    const b = stableStringBucket('air-123', 7);
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(7);
  });

  it('rejects cycleDays < 1', () => {
    expect(() => stableStringBucket('x', 0)).toThrow(/cycleDays/);
  });
});

describe('slice rotation day index', () => {
  it('maps UTC midnight days into cycle', () => {
    const d0 = new Date('2026-07-14T00:00:00.000Z');
    const d1 = new Date('2026-07-15T00:00:00.000Z');
    const i0 = getSliceRotationDayIndex(d0, 7);
    const i1 = getSliceRotationDayIndex(d1, 7);
    expect((i1 - i0 + 7) % 7).toBe(1);
  });
});

describe('filterProductsForSliceRotation', () => {
  const day = new Date('2026-07-15T00:00:00.000Z');
  const map = { sharte: { cycleDays: 7 } };

  it('returns all items when konk has no config', () => {
    const items = [{ productId: 'a-1' }, { productId: 'a-2' }];
    const { filtered, rotation } = filterProductsForSliceRotation(items, day, 'air', { map: {} });
    expect(rotation).toBeNull();
    expect(filtered).toEqual(items);
  });

  it('keeps only due bucket for configured konk', () => {
    const items = Array.from({ length: 21 }, (_, i) => ({ productId: `sharte-p${i}` }));
    const { filtered, rotation } = filterProductsForSliceRotation(items, day, 'sharte', { map });
    expect(rotation?.cycleDays).toBe(7);
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.length).toBeLessThan(items.length);
    for (const item of filtered) {
      expect(isProductDueForSliceRotation(item.productId, day, { cycleDays: 7 })).toBe(true);
      expect(getProductRotationBucket(item.productId, 7)).toBe(rotation!.dayIndex);
    }
  });

  it('env overlay overrides code map', () => {
    const config = resolveSliceRotationConfig('air', {
      map: {},
      envJson: JSON.stringify({ air: { cycleDays: 3 } }),
    });
    expect(config).toEqual({ cycleDays: 3 });
  });
});
