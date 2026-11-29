import { toSliceDate } from '@balloons/domain';

/**
 * Month key: UTC midnight of the 1st of the calendar month of `toSliceDate(d)`.
 * Matches wh `toSliceMonthDate`.
 */
export function toSliceMonthDate(d: Date): Date {
  const day = toSliceDate(d);
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1, 0, 0, 0, 0));
}

/** YYYY-MM-DD key inside `sku_slice_months.days`. Matches wh `toSliceMonthDayKey`. */
export function toSliceMonthDayKey(d: Date): string {
  return toSliceDate(d).toISOString().slice(0, 10);
}

/** Inclusive list of month keys covering [from, to] slice days. */
export function listMonthDatesInRange(from: Date, to: Date): Date[] {
  const start = toSliceMonthDate(from);
  const end = toSliceMonthDate(to);
  const out: Date[] = [];
  let cur = start;
  while (cur.getTime() <= end.getTime()) {
    out.push(cur);
    cur = new Date(Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth() + 1, 1, 0, 0, 0, 0));
  }
  return out;
}
