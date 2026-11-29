import { describe, expect, it } from 'vitest';
import { formatIsoDate, rangeForPreset } from './datePresets.js';

describe('rangeForPreset', () => {
  it('computes inclusive 7d ending today', () => {
    const today = new Date(2026, 6, 16); // Jul 16
    expect(rangeForPreset('7d', today)).toEqual({
      dateFrom: '2026-07-10',
      dateTo: '2026-07-16',
    });
  });

  it('computes 30d', () => {
    const today = new Date(2026, 6, 16);
    expect(rangeForPreset('30d', today)).toEqual({
      dateFrom: '2026-06-17',
      dateTo: '2026-07-16',
    });
  });

  it('computes MTD from first of month', () => {
    const today = new Date(2026, 6, 16);
    expect(rangeForPreset('mtd', today)).toEqual({
      dateFrom: '2026-07-01',
      dateTo: '2026-07-16',
    });
  });

  it('formats iso date', () => {
    expect(formatIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
