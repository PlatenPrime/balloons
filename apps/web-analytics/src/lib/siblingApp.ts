import { dateInputToWireDay } from './dateWire.js';

export const DEFAULT_SLICES_APP_URL = 'http://localhost:5173';

export function slicesAppBaseUrl(env: { VITE_SLICES_APP_URL?: string } = import.meta.env): string {
  const raw = env.VITE_SLICES_APP_URL?.trim();
  return (raw && raw.length > 0 ? raw : DEFAULT_SLICES_APP_URL).replace(/\/$/, '');
}

export type SlicesDayLinkInput = {
  konk: string;
  /** Prefer `dateTo` as the ops day; fall back to `dateFrom`. */
  dateFrom: string;
  dateTo: string;
};

/** Absolute URL into web-slices day monitor. */
export function buildSlicesDayHref(
  input: SlicesDayLinkInput,
  env?: { VITE_SLICES_APP_URL?: string },
): string {
  const ymd = input.dateTo || input.dateFrom;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(ymd) ? dateInputToWireDay(ymd) : ymd;
  const params = new URLSearchParams();
  params.set('konk', input.konk);
  params.set('day', day);
  return `${slicesAppBaseUrl(env)}/slices?${params.toString()}`;
}
