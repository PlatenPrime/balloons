import { describe, expect, it } from 'vitest';
import { konkProdGroupsQueryKey, skugrDrillQueryKeys } from './prefetchReports.js';

describe('prefetchReports keys', () => {
  it('builds stable query keys', () => {
    const applied = {
      konk: 'air',
      prod: 'sample-prod',
      dateFrom: '2026-07-14',
      dateTo: '2026-07-16',
    };
    expect(konkProdGroupsQueryKey(applied)).toEqual(['reports', 'konk-prod-groups', applied]);
    expect(skugrDrillQueryKeys({ skugrId: 'g1', dateFrom: 'a', dateTo: 'b' })).toEqual({
      daily: ['reports', 'skugr-daily', { skugrId: 'g1', dateFrom: 'a', dateTo: 'b' }],
      skus: ['reports', 'skugr-skus-sales', { skugrId: 'g1', dateFrom: 'a', dateTo: 'b' }],
    });
  });
});
