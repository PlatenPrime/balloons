import { wireDayToDateInput } from './urlSearch.js';

export const DEFAULT_ANALYTICS_APP_URL = 'http://localhost:5174';

export function analyticsAppBaseUrl(
  env: { VITE_ANALYTICS_APP_URL?: string } = import.meta.env,
): string {
  const raw = env.VITE_ANALYTICS_APP_URL?.trim();
  return (raw && raw.length > 0 ? raw : DEFAULT_ANALYTICS_APP_URL).replace(/\/$/, '');
}

export type AnalyticsSalesLinkInput = {
  konk: string;
  day: string;
  prod?: string;
  path?: '/sales' | '/stock';
};

/** Absolute URL into web-analytics sales/stock with day mapped to YYYY-MM-DD range. */
export function buildAnalyticsReportHref(
  input: AnalyticsSalesLinkInput,
  env?: { VITE_ANALYTICS_APP_URL?: string },
): string {
  const ymd = wireDayToDateInput(input.day);
  const params = new URLSearchParams();
  params.set('konk', input.konk);
  params.set('dateFrom', ymd);
  params.set('dateTo', ymd);
  if (input.prod) params.set('prod', input.prod);
  const path = input.path ?? '/sales';
  return `${analyticsAppBaseUrl(env)}${path}?${params.toString()}`;
}
