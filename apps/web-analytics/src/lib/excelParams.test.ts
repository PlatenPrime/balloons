import { describe, expect, it } from 'vitest';
import {
  buildParamsForKind,
  defaultFormState,
  defaultParamsForKind,
  excelDownloadFilename,
  excelFormReady,
  excelFormReadyHint,
  excelKindGroup,
  excelSelectionBreadthHint,
} from './excelParams.js';
import { defaultDateFrom, defaultDateTo, DEFAULT_KONK, DEFAULT_PROD } from './urlSearch.js';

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
    expect(defaultParamsForKind('sku-catalog-new-since')).toEqual({ since: defaultDateFrom() });
    expect(defaultParamsForKind('sku-catalog-invalid')).toEqual({ konk: 'all' });
  });

  it('returns date-bounded one-sku and selection defaults', () => {
    expect(defaultParamsForKind('sku-one-sales')).toEqual({
      skuId: '',
      dateFrom: defaultDateFrom(),
      dateTo: defaultDateTo(),
    });
    expect(defaultParamsForKind('sku-selection-sales')).toEqual({
      dateFrom: defaultDateFrom(),
      dateTo: defaultDateTo(),
      selectAll: true,
    });
  });

  it('builds konk params with optional skugrIds', () => {
    const form = { ...defaultFormState(), skugrIds: ['g1', 'g2'] };
    expect(buildParamsForKind('sku-konk-sales', form)).toEqual({
      konk: DEFAULT_KONK,
      prod: DEFAULT_PROD,
      dateFrom: defaultDateFrom(),
      dateTo: defaultDateTo(),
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
      dateFrom: defaultDateFrom(),
      dateTo: defaultDateTo(),
      skuIds: ['s1', 's2'],
    });
  });
});

describe('excelFormReady / hints', () => {
  it('blocks one-sku / skugr / konk until required picks', () => {
    const empty = defaultFormState();
    expect(excelFormReady('sku-one-sales', empty)).toBe(false);
    expect(excelFormReadyHint('sku-one-sales', empty)).toMatch(/SKU/);
    expect(excelFormReady('sku-one-sales', { ...empty, skuId: 's1' })).toBe(true);

    expect(excelFormReady('sku-skugr-sales', empty)).toBe(false);
    expect(excelFormReady('sku-skugr-sales', { ...empty, skugrId: 'g1' })).toBe(true);

    expect(excelFormReady('sku-konk-sales', empty)).toBe(false);
    expect(excelFormReadyHint('sku-konk-sales', empty)).toMatch(/competitor/);
    expect(excelFormReady('sku-konk-sales', { ...empty, konk: 'air' })).toBe(true);
  });

  it('allows catalog and selectAll selection; requires skuIds otherwise', () => {
    const empty = defaultFormState();
    expect(excelFormReady('sku-catalog-invalid', empty)).toBe(true);
    expect(excelFormReady('sku-selection-sales', empty)).toBe(true);
    expect(excelFormReady('sku-selection-sales', { ...empty, selectAll: false })).toBe(false);
    expect(
      excelFormReady('sku-selection-sales', { ...empty, selectAll: false, skuIds: ['s1'] }),
    ).toBe(true);
  });

  it('warns when selectAll has no narrowing filters', () => {
    const empty = defaultFormState();
    expect(excelSelectionBreadthHint('sku-selection-sales', empty)).toMatch(/all SKUs/);
    expect(
      excelSelectionBreadthHint('sku-selection-sales', { ...empty, konkName: 'air' }),
    ).toBeNull();
    expect(excelSelectionBreadthHint('sku-one-sales', empty)).toBeNull();
  });
});

describe('excelDownloadFilename', () => {
  it('prefers job filename then kind.xlsx', () => {
    expect(excelDownloadFilename({ kind: 'sku-one-sales', filename: 'a.xlsx' })).toBe('a.xlsx');
    expect(excelDownloadFilename({ kind: 'sku-one-sales' })).toBe('sku-one-sales.xlsx');
  });
});
