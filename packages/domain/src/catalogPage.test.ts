import { describe, expect, it } from 'vitest';
import {
  buildCatalogPagination,
  collectCatalogPages,
  escapeRegex,
  normalizeCatalogLimit,
  normalizeCatalogPage,
  type CatalogPage,
} from './catalogPage.js';

describe('catalogPage helpers', () => {
  it('normalizes page and limit', () => {
    expect(normalizeCatalogPage(undefined)).toBe(1);
    expect(normalizeCatalogPage(0)).toBe(1);
    expect(normalizeCatalogPage(3.9)).toBe(3);
    expect(normalizeCatalogLimit(undefined)).toBe(20);
    expect(normalizeCatalogLimit(0)).toBe(1);
    expect(normalizeCatalogLimit(500)).toBe(100);
  });

  it('builds pagination flags', () => {
    expect(buildCatalogPagination(1, 20, 0)).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrev: false,
    });
    expect(buildCatalogPagination(2, 10, 25)).toMatchObject({
      totalPages: 3,
      hasNext: true,
      hasPrev: true,
    });
  });

  it('escapes regex metacharacters', () => {
    expect(escapeRegex('12" (a)')).toBe('12" \\(a\\)');
  });

  it('collects all catalog pages', async () => {
    const pages: CatalogPage<string>[] = [
      {
        items: ['a', 'b'],
        pagination: buildCatalogPagination(1, 2, 3),
      },
      {
        items: ['c'],
        pagination: buildCatalogPagination(2, 2, 3),
      },
    ];
    const items = await collectCatalogPages(async (page) => pages[page - 1]!);
    expect(items).toEqual(['a', 'b', 'c']);
  });
});
