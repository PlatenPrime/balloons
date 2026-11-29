import {
  assertRangeCap,
  InvalidDateRangeError,
  RangeCapError,
  type RangeCapKind,
} from '@balloons/domain';
import { HttpError } from './errors.js';

/** Parse-ready assert that maps domain range errors to HTTP 400. */
export function requireRangeCap(dateFrom: Date, dateTo: Date, kind: RangeCapKind): void {
  try {
    assertRangeCap(dateFrom, dateTo, kind);
  } catch (err) {
    if (err instanceof InvalidDateRangeError) {
      throw new HttpError(400, err.code);
    }
    if (err instanceof RangeCapError) {
      throw new HttpError(400, err.code, {
        kind: err.kind,
        maxDays: err.maxDays,
        actualDays: err.actualDays,
      });
    }
    throw err;
  }
}
