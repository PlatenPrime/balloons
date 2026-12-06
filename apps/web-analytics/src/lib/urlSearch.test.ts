import { describe, expect, it } from 'vitest';
import {
  DEFAULT_KONK,
  DEFAULT_PROD,
  defaultDateFrom,
  defaultDateRange,
  defaultDateTo,
  parseKonkDateRangeSearch,
  parseProdDateRangeSearch,
  parseReportRangeSearch,
  parseSelectionPieSearch,
  parseSkuByDateSearch,
  parseSkuRangeSearch,
  parseSkugrDrillSearch,
  patchReportRangeSearch,
  writeReportRangeSearch,
  writeSelectionPieSearch,
  writeSkuByDateSearch,
  writeSkuRangeSearch,
} from './urlSearch.js';

describe('report URL search helpers', () => {
  it('defaults dates to inclusive last 7 days', () => {
    const today = new Date(2026, 6, 16);
    expect(defaultDateRange(today)).toEqual({
      dateFrom: '2026-07-10',
      dateTo: '2026-07-16',
    });
    expect(defaultDateFrom(today)).toBe('2026-07-10');
    expect(defaultDateTo(today)).toBe('2026-07-16');
  });

  it('parses report range with date defaults and empty konk/prod', () => {
    expect(parseReportRangeSearch(new URLSearchParams())).toEqual({
      konk: DEFAULT_KONK,
      prod: DEFAULT_PROD,
      dateFrom: defaultDateFrom(),
      dateTo: defaultDateTo(),
    });
    expect(DEFAULT_KONK).toBe('');
    expect(DEFAULT_PROD).toBe('');
    const written = writeReportRangeSearch({
      konk: '',
      prod: '',
      dateFrom: defaultDateFrom(),
      dateTo: defaultDateTo(),
    });
    expect(written.has('konk')).toBe(false);
    expect(written.has('prod')).toBe(false);
  });

  it('round-trips report range including skugrIds', () => {
    const written = writeReportRangeSearch({
      konk: 'air',
      prod: 'sample-prod',
      dateFrom: '2026-07-14',
      dateTo: '2026-07-16',
      skugrIds: 'skugr-1',
    });
    expect(parseReportRangeSearch(written)).toEqual({
      konk: 'air',
      prod: 'sample-prod',
      dateFrom: '2026-07-14',
      dateTo: '2026-07-16',
      skugrIds: 'skugr-1',
    });
  });

  it('patches without writing undefined skugrIds', () => {
    const next = patchReportRangeSearch(
      {
        konk: 'air',
        prod: 'sample-prod',
        dateFrom: '2026-07-14',
        dateTo: '2026-07-16',
        skugrIds: 'x',
      },
      { skugrIds: null },
    );
    expect(next.skugrIds).toBeUndefined();
    expect(writeReportRangeSearch(next).has('skugrIds')).toBe(false);
  });

  it('parses konk / prod / skugr / selection searches', () => {
    expect(parseKonkDateRangeSearch(new URLSearchParams('konk=balun'))).toMatchObject({
      konk: 'balun',
      dateFrom: defaultDateFrom(),
    });
    expect(
      parseProdDateRangeSearch(new URLSearchParams('prod=latex&excludeKonks=air')),
    ).toMatchObject({
      prod: 'latex',
      excludeKonks: 'air',
    });
    expect(parseSkugrDrillSearch(new URLSearchParams('skugrId=g1'))).toMatchObject({
      skugrId: 'g1',
    });
    const selection = parseSelectionPieSearch(new URLSearchParams('selectAll=true&konkName=air'));
    expect(selection.selectAll).toBe(true);
    expect(selection.konkName).toBe('air');
    expect(writeSelectionPieSearch(selection).get('selectAll')).toBe('true');
  });

  it('round-trips sku by-date and range searches', () => {
    const byDate = writeSkuByDateSearch({ skuId: 's1', date: '2026-07-15' });
    expect(parseSkuByDateSearch(byDate)).toEqual({ skuId: 's1', date: '2026-07-15' });
    const range = writeSkuRangeSearch({
      skuId: 's1',
      dateFrom: '2026-07-14',
      dateTo: '2026-07-16',
    });
    expect(parseSkuRangeSearch(range)).toEqual({
      skuId: 's1',
      dateFrom: '2026-07-14',
      dateTo: '2026-07-16',
    });
  });
});
