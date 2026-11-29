import { describe, expect, it } from 'vitest';
import {
  buildParamsForKind,
  defaultFormState,
  defaultParamsForKind,
  excelDownloadFilename,
  excelKindGroup,
  withDefaultSkuId,
} from './excelParams.js';
import { DEFAULT_DATE_FROM, DEFAULT_DATE_TO, DEFAULT_KONK, DEFAULT_PROD } from './urlSearch.js';

describe('excelKindGroup', () => {
  it('maps kinds to form groups', () => {
    expect(excelKindGroup('sku-catalog-invalid')).toBe('catalog');
    expect(excelKindGroup('sku-one-sales')).toBe('one-sku');
    expect(excelKindGroup('sku-skugr-skus-share')).toBe('skugr');
    expect(excelKindGroup('sku-konk-stock')).toBe('konk');
    expect(excelKindGroup('sku-selection-sales')).toBe('selection');
  });
});

describe('defaultParamsForKind / buildParamsForKind', () => {
  it('returns catalog defaults', () => {
    expect(defaultParamsForKind('sku-catalog-new-since')).toEqual({ since: DEFAULT_DATE_FROM });
    expect(defaultParamsForKind('sku-catalog-invalid')).toEqual({ konk: DEFAULT_KONK });
  });

  it('returns date-bounded one-sku and selection defaults', () => {
    expect(defaultParamsForKind('sku-one-sales')).toEqual({
      skuId: '',
      dateFrom: DEFAULT_DATE_FROM,
      dateTo: DEFAULT_DATE_TO,
    });
    expect(defaultParamsForKind('sku-selection-sales')).toMatchObject({
      selectAll: true,
      konkName: DEFAULT_KONK,
    });
  });

  it('builds konk params with optional skugrIds', () => {
    const form = { ...defaultFormState(), skugrIds: ['g1', 'g2'] };
    expect(buildParamsForKind('sku-konk-sales', form)).toEqual({
      konk: DEFAULT_KONK,
      prod: DEFAULT_PROD,
      dateFrom: DEFAULT_DATE_FROM,
      dateTo: DEFAULT_DATE_TO,
      skugrIds: ['g1', 'g2'],
    });
  });

  it('builds selection with explicit skuIds', () => {
    const form = {
      ...defaultFormState(),
      selectAll: false,
      skuIds: ['s1', 's2'],
    };
    expect(buildParamsForKind('sku-selection-stock', form)).toEqual({
      dateFrom: DEFAULT_DATE_FROM,
      dateTo: DEFAULT_DATE_TO,
      skuIds: ['s1', 's2'],
    });
  });
});

describe('withDefaultSkuId', () => {
  it('fills empty skuId only for one-sku kinds', () => {
    expect(withDefaultSkuId('sku-one-sales', { skuId: '' }, 'sku-1')).toEqual({
      skuId: 'sku-1',
    });
    expect(withDefaultSkuId('sku-one-sales', { skuId: 'keep' }, 'sku-1')).toEqual({
      skuId: 'keep',
    });
    expect(withDefaultSkuId('sku-konk-sales', { skuId: '' }, 'sku-1')).toEqual({ skuId: '' });
  });
});

describe('excelDownloadFilename', () => {
  it('prefers job filename then kind.xlsx', () => {
    expect(excelDownloadFilename({ kind: 'sku-one-sales', filename: 'a.xlsx' })).toBe('a.xlsx');
    expect(excelDownloadFilename({ kind: 'sku-one-sales' })).toBe('sku-one-sales.xlsx');
  });
});
