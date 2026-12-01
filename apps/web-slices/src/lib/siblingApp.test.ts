import { describe, expect, it } from 'vitest';
import { analyticsAppBaseUrl, buildAnalyticsReportHref } from './siblingApp.js';

describe('siblingApp (slices → analytics)', () => {
  it('defaults analytics base URL and strips trailing slash', () => {
    expect(analyticsAppBaseUrl({})).toBe('http://localhost:5174');
    expect(analyticsAppBaseUrl({ VITE_ANALYTICS_APP_URL: 'http://analytics.local/' })).toBe(
      'http://analytics.local',
    );
  });

  it('maps wire day to YYYY-MM-DD sales filters', () => {
    const href = buildAnalyticsReportHref(
      { konk: 'air', day: '2026-07-15T00:00:00.000Z', prod: 'sample-prod' },
      {},
    );
    expect(href).toBe(
      'http://localhost:5174/sales?konk=air&dateFrom=2026-07-15&dateTo=2026-07-15&prod=sample-prod',
    );
  });

  it('can target stock path without prod', () => {
    const href = buildAnalyticsReportHref(
      { konk: 'air', day: '2026-07-15T00:00:00.000Z', path: '/stock' },
      { VITE_ANALYTICS_APP_URL: 'https://a.example' },
    );
    expect(href).toBe('https://a.example/stock?konk=air&dateFrom=2026-07-15&dateTo=2026-07-15');
  });
});
