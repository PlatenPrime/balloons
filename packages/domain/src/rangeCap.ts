import { toSliceDate } from './sliceDate.js';

/** Max inclusive slice days for expensive discover (pack-flips preview, band-spike/stock-band discover). */
export const RANGE_CAP_DISCOVER_DAYS = 93;

/** Max inclusive slice days for post-correction ranges (band-spike correct). */
export const RANGE_CAP_POST_CORRECT_DAYS = 31;

/** Max inclusive slice days for patch/apply ranges (pack-flips apply, stock-band batch). */
export const RANGE_CAP_PATCH_DAYS = 366;

export type RangeCapKind = 'discover' | 'post-correct' | 'patch';

const CAP_BY_KIND: Record<RangeCapKind, number> = {
  discover: RANGE_CAP_DISCOVER_DAYS,
  'post-correct': RANGE_CAP_POST_CORRECT_DAYS,
  patch: RANGE_CAP_PATCH_DAYS,
};

export function rangeCapDays(kind: RangeCapKind): number {
  return CAP_BY_KIND[kind];
}

/** Inclusive count of slice calendar days between `dateFrom` and `dateTo` (Kyiv keys). */
export function inclusiveSliceDaySpan(dateFrom: Date, dateTo: Date): number {
  const fromMs = toSliceDate(dateFrom).getTime();
  const toMs = toSliceDate(dateTo).getTime();
  if (toMs < fromMs) return -1;
  return Math.floor((toMs - fromMs) / 86_400_000) + 1;
}

export class RangeCapError extends Error {
  readonly code = 'range_cap_exceeded' as const;
  readonly kind: RangeCapKind;
  readonly maxDays: number;
  readonly actualDays: number;

  constructor(kind: RangeCapKind, actualDays: number) {
    const maxDays = rangeCapDays(kind);
    super(`Range exceeds ${kind} cap of ${maxDays} days (got ${actualDays})`);
    this.name = 'RangeCapError';
    this.kind = kind;
    this.maxDays = maxDays;
    this.actualDays = actualDays;
  }
}

export class InvalidDateRangeError extends Error {
  readonly code = 'invalid_date_range' as const;

  constructor() {
    super('dateTo must be on or after dateFrom');
    this.name = 'InvalidDateRangeError';
  }
}

/** Throws `InvalidDateRangeError` or `RangeCapError` when the inclusive span is invalid or too large. */
export function assertRangeCap(dateFrom: Date, dateTo: Date, kind: RangeCapKind): void {
  const actualDays = inclusiveSliceDaySpan(dateFrom, dateTo);
  if (actualDays < 1) throw new InvalidDateRangeError();
  const maxDays = rangeCapDays(kind);
  if (actualDays > maxDays) throw new RangeCapError(kind, actualDays);
}
