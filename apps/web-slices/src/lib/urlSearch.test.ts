import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SLICE_DAY,
  DEFAULT_SLICE_KONK,
  buildCorrectionsHref,
  dateInputToWireDay,
  parseCatalogListSearch,
  parseCorrectionsSearch,
  parseJobsSearch,
  parseSlicesSearch,
  patchCatalogListSearch,
  wireDayToDateInput,
  writeCatalogListSearch,
  writeCorrectionsSearch,
  writeJobsSearch,
  writeSlicesSearch,
} from './urlSearch.js';

describe('urlSearch', () => {
  it('parses slices search with defaults', () => {
    expect(parseSlicesSearch(new URLSearchParams())).toEqual({
      konk: DEFAULT_SLICE_KONK,
      day: DEFAULT_SLICE_DAY,
    });
    expect(parseSlicesSearch(new URLSearchParams('konk=balun&day=2026-01-01'))).toEqual({
      konk: 'balun',
      day: '2026-01-01',
    });
  });

  it('round-trips slices search', () => {
    const params = writeSlicesSearch({ konk: 'air', day: '2026-07-15T00:00:00.000Z' });
    expect(parseSlicesSearch(params)).toEqual({
      konk: 'air',
      day: '2026-07-15T00:00:00.000Z',
    });
  });

  it('parses optional catalog filters', () => {
    expect(parseCatalogListSearch(new URLSearchParams())).toEqual({ page: 1, limit: 20 });
    expect(
      parseCatalogListSearch(
        new URLSearchParams('konkName=air&isInvalid=true&isSliced=false&page=2&search=alpha'),
      ),
    ).toEqual({
      page: 2,
      limit: 20,
      search: 'alpha',
      konkName: 'air',
      isInvalid: true,
      isSliced: false,
    });
    const written = writeCatalogListSearch({
      page: 1,
      limit: 20,
      konkName: 'air',
      isInvalid: true,
    });
    expect(written.get('konkName')).toBe('air');
    expect(written.get('isInvalid')).toBe('true');
    expect(written.get('isSliced')).toBeNull();
    expect(written.get('page')).toBeNull();
  });

  it('patches catalog filters with null clears and resets page', () => {
    expect(
      patchCatalogListSearch(
        { page: 3, limit: 20, konkName: 'air', isInvalid: true },
        { isInvalid: null },
      ),
    ).toEqual({ page: 1, limit: 20, konkName: 'air' });
    expect(
      patchCatalogListSearch({ page: 2, limit: 20, konkName: 'air' }, { konkName: null }),
    ).toEqual({ page: 1, limit: 20 });
    expect(patchCatalogListSearch({ page: 1, limit: 20 }, { isSliced: true })).toEqual({
      page: 1,
      limit: 20,
      isSliced: true,
    });
  });

  it('keeps search and prodName when patching konkName', () => {
    expect(
      patchCatalogListSearch(
        { page: 2, limit: 50, search: 'alpha', konkName: 'air', prodName: 'latex' },
        { konkName: 'balun' },
      ),
    ).toEqual({
      page: 1,
      limit: 50,
      search: 'alpha',
      konkName: 'balun',
      prodName: 'latex',
    });
  });

  it('converts wire day ↔ date input', () => {
    expect(wireDayToDateInput('2026-07-15T00:00:00.000Z')).toBe('2026-07-15');
    expect(dateInputToWireDay('2026-07-15')).toBe('2026-07-15T00:00:00.000Z');
  });

  it('round-trips corrections + jobs search', () => {
    const corr = writeCorrectionsSearch({
      konk: 'air',
      productIds: 'air-P1,air-P2',
      dateFrom: DEFAULT_SLICE_DAY,
      dateTo: DEFAULT_SLICE_DAY,
      stockMin: '50',
    });
    expect(parseCorrectionsSearch(corr)).toMatchObject({
      konk: 'air',
      productIds: 'air-P1,air-P2',
      stockMin: '50',
    });
    expect(buildCorrectionsHref('/pack-flips', { konk: 'air', productIds: 'x' })).toContain(
      'productIds=x',
    );
    // dateTo omitted → mirrors the provided dateFrom (not an independent default).
    const onlyFrom = new URLSearchParams(
      buildCorrectionsHref('/band-spike', {
        konk: 'air',
        productIds: 'p1',
        dateFrom: '2026-08-01T00:00:00.000Z',
      }).split('?')[1],
    );
    expect(onlyFrom.get('dateFrom')).toBe('2026-08-01T00:00:00.000Z');
    expect(onlyFrom.get('dateTo')).toBe(onlyFrom.get('dateFrom'));

    // Both omitted → dateFrom resolves to DEFAULT_SLICE_DAY; dateTo mirrors that resolved value.
    const noDates = new URLSearchParams(
      buildCorrectionsHref('/pack-flips', { konk: 'air', productIds: 'x' }).split('?')[1],
    );
    const resolvedFrom = noDates.get('dateFrom');
    expect(resolvedFrom).toBe(DEFAULT_SLICE_DAY);
    expect(noDates.get('dateTo')).toBe(resolvedFrom);
    expect(parseJobsSearch(writeJobsSearch({ kind: 'slice.run', konk: 'air' }))).toEqual({
      kind: 'slice.run',
      konk: 'air',
    });
  });
});
