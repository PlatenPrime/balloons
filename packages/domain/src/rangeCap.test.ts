import { describe, expect, it } from 'vitest';
import {
  RANGE_CAP_DISCOVER_DAYS,
  RANGE_CAP_PATCH_DAYS,
  RANGE_CAP_POST_CORRECT_DAYS,
  assertRangeCap,
  inclusiveSliceDaySpan,
  InvalidDateRangeError,
  RangeCapError,
  rangeCapDays,
} from './rangeCap.js';

describe('inclusiveSliceDaySpan', () => {
  it('counts inclusive Kyiv slice days', () => {
    const from = new Date('2026-08-01T12:00:00.000Z');
    const to = new Date('2026-08-03T12:00:00.000Z');
    expect(inclusiveSliceDaySpan(from, to)).toBe(3);
  });

  it('returns 1 for the same day', () => {
    const d = new Date('2026-08-01T12:00:00.000Z');
    expect(inclusiveSliceDaySpan(d, d)).toBe(1);
  });

  it('returns -1 when to is before from', () => {
    const from = new Date('2026-08-03T12:00:00.000Z');
    const to = new Date('2026-08-01T12:00:00.000Z');
    expect(inclusiveSliceDaySpan(from, to)).toBe(-1);
  });
});

describe('assertRangeCap', () => {
  it('exposes roadmap constants', () => {
    expect(rangeCapDays('discover')).toBe(RANGE_CAP_DISCOVER_DAYS);
    expect(rangeCapDays('post-correct')).toBe(RANGE_CAP_POST_CORRECT_DAYS);
    expect(rangeCapDays('patch')).toBe(RANGE_CAP_PATCH_DAYS);
    expect(RANGE_CAP_DISCOVER_DAYS).toBe(93);
    expect(RANGE_CAP_POST_CORRECT_DAYS).toBe(31);
    expect(RANGE_CAP_PATCH_DAYS).toBe(366);
  });

  it('allows ranges within the discover cap', () => {
    const from = new Date('2026-01-01T12:00:00.000Z');
    const to = new Date('2026-04-03T12:00:00.000Z'); // 93 days inclusive
    expect(() => assertRangeCap(from, to, 'discover')).not.toThrow();
  });

  it('rejects discover ranges over 93d', () => {
    const from = new Date('2026-01-01T12:00:00.000Z');
    const to = new Date('2026-04-04T12:00:00.000Z'); // 94 days
    expect(() => assertRangeCap(from, to, 'discover')).toThrow(RangeCapError);
  });

  it('rejects inverted ranges', () => {
    const from = new Date('2026-08-10T12:00:00.000Z');
    const to = new Date('2026-08-01T12:00:00.000Z');
    expect(() => assertRangeCap(from, to, 'patch')).toThrow(InvalidDateRangeError);
  });

  it('rejects post-correct over 31d and patch over 366d', () => {
    const from = new Date('2026-01-01T12:00:00.000Z');
    expect(() =>
      assertRangeCap(from, new Date('2026-02-02T12:00:00.000Z'), 'post-correct'),
    ).toThrow(RangeCapError);
    expect(() => assertRangeCap(from, new Date('2027-01-02T12:00:00.000Z'), 'patch')).toThrow(
      RangeCapError,
    );
  });
});
