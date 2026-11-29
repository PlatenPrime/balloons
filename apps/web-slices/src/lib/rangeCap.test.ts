import { describe, expect, it } from 'vitest';
import { RANGE_CAP_DISCOVER_DAYS, inclusiveWireDaySpan, validateRangeCap } from './rangeCap.js';

describe('validateRangeCap', () => {
  it('counts inclusive days', () => {
    expect(inclusiveWireDaySpan('2026-08-01T00:00:00.000Z', '2026-08-03T00:00:00.000Z')).toBe(3);
  });

  it('rejects over discover cap', () => {
    expect(
      validateRangeCap('2026-01-01T00:00:00.000Z', '2026-04-04T00:00:00.000Z', 'discover'),
    ).toContain(String(RANGE_CAP_DISCOVER_DAYS));
  });

  it('allows within post-correct cap', () => {
    expect(
      validateRangeCap('2026-08-01T00:00:00.000Z', '2026-08-31T00:00:00.000Z', 'post-correct'),
    ).toBeNull();
  });
});
