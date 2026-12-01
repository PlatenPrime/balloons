import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp, loginToken } from '../test/createTestApp.js';
import { CATALOG_CACHE_SECONDS, REPORTS_CACHE_SECONDS } from './cache.js';

describe('private Cache-Control on GET catalog / reports', () => {
  it('sets short TTL headers', async () => {
    const { app } = await createTestApp();
    const token = await loginToken(app);

    const catalog = await request(app)
      .get('/catalog/konks')
      .set('authorization', `Bearer ${token}`);
    expect(catalog.status).toBe(200);
    expect(catalog.headers['cache-control']).toBe(`private, max-age=${CATALOG_CACHE_SECONDS}`);

    const reports = await request(app)
      .get('/reports/sales-series')
      .query({
        konk: 'air',
        prod: 'sample-prod',
        dateFrom: '2026-07-14',
        dateTo: '2026-07-16',
      })
      .set('authorization', `Bearer ${token}`);
    expect(reports.status).toBe(200);
    expect(reports.headers['cache-control']).toBe(`private, max-age=${REPORTS_CACHE_SECONDS}`);
  });
});
