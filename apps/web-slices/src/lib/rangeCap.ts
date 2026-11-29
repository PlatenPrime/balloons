/** Mirrors `@balloons/domain` range caps for client-side validation before submit. */

export const RANGE_CAP_DISCOVER_DAYS = 93;
export const RANGE_CAP_POST_CORRECT_DAYS = 31;
export const RANGE_CAP_PATCH_DAYS = 366;

export type RangeCapKind = 'discover' | 'post-correct' | 'patch';

const CAP_BY_KIND: Record<RangeCapKind, number> = {
  discover: RANGE_CAP_DISCOVER_DAYS,
  'post-correct': RANGE_CAP_POST_CORRECT_DAYS,
  patch: RANGE_CAP_PATCH_DAYS,
};

function toUtcMidnightMs(wire: string): number | null {
  const d = new Date(wire);
  if (Number.isNaN(d.getTime())) return null;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function inclusiveWireDaySpan(dateFrom: string, dateTo: string): number {
  const fromMs = toUtcMidnightMs(dateFrom);
  const toMs = toUtcMidnightMs(dateTo);
  if (fromMs === null || toMs === null) return -1;
  if (toMs < fromMs) return -1;
  return Math.floor((toMs - fromMs) / 86_400_000) + 1;
}

/** Returns an error message when the range is invalid or over cap; otherwise null. */
export function validateRangeCap(
  dateFrom: string,
  dateTo: string,
  kind: RangeCapKind,
): string | null {
  const actualDays = inclusiveWireDaySpan(dateFrom, dateTo);
  if (actualDays < 1) return 'dateTo must be on or after dateFrom';
  const maxDays = CAP_BY_KIND[kind];
  if (actualDays > maxDays) {
    return `Range exceeds ${kind} limit of ${maxDays} days (got ${actualDays})`;
  }
  return null;
}
