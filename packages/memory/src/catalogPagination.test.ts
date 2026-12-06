import { describe, expect, it } from 'vitest';
import { createInMemoryCatalogStore } from './inMemoryCatalogStore.js';

describe('in-memory catalog pagination', () => {
  it('pages, searches, and filters skugrs by prodName', async () => {
    const catalog = createInMemoryCatalogStore();
    await catalog.seedKonk({
      id: 'k1',
      name: 'air',
      title: 'Air',
      url: '',
      imageUrl: '',
      recountDays: [],
    });
    await catalog.seedProd({ id: 'p1', name: 'belbal', title: 'Belbal', imageUrl: 'b.png' });
    await catalog.seedProd({ id: 'p2', name: 'gemar', title: 'Gemar', imageUrl: 'g.png' });

    for (const [id, title, prodName] of [
      ['g1', 'Alpha group', 'belbal'],
      ['g2', 'Beta group', 'gemar'],
      ['g3', 'Gamma group', 'belbal'],
      ['g4', 'Delta group', 'gemar'],
      ['g5', 'Epsilon group', 'belbal'],
    ] as const) {
      await catalog.seedSkugr({
        id,
        konkName: 'air',
        prodName,
        title,
        url: '',
        isSliced: true,
        skuIds: [],
      });
    }

    const page1 = await catalog.listSkugrs({ konkName: 'air', page: 1, limit: 2 });
    expect(page1.items.map((g) => g.title)).toEqual(['Alpha group', 'Beta group']);
    expect(page1.pagination).toMatchObject({
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
      hasNext: true,
      hasPrev: false,
    });

    const belbal = await catalog.listSkugrs({
      konkName: 'air',
      prodName: 'belbal',
      page: 1,
      limit: 10,
    });
    expect(belbal.items.map((g) => g.title)).toEqual([
      'Alpha group',
      'Epsilon group',
      'Gamma group',
    ]);
    expect(belbal.pagination.total).toBe(3);

    const search = await catalog.listSkugrs({
      konkName: 'air',
      search: 'delta',
      page: 1,
      limit: 10,
    });
    expect(search.items.map((g) => g.id)).toEqual(['g4']);
  });

  it('searches skus across title, productId, and artikul', async () => {
    const catalog = createInMemoryCatalogStore();
    await catalog.seedSku({
      id: 's1',
      konkName: 'air',
      prodName: 'belbal',
      productId: 'PID-99',
      artikul: 'ART-7',
      title: 'Red balloon',
      url: '',
      imageUrl: '',
      isInvalid: false,
    });
    await catalog.seedSku({
      id: 's2',
      konkName: 'air',
      prodName: 'belbal',
      productId: 'OTHER',
      artikul: 'X',
      title: 'Blue balloon',
      url: '',
      imageUrl: '',
      isInvalid: false,
    });

    expect((await catalog.listSkus({ search: 'PID-99' })).items.map((s) => s.id)).toEqual(['s1']);
    expect((await catalog.listSkus({ search: 'ART-7' })).items.map((s) => s.id)).toEqual(['s1']);
    expect((await catalog.listSkus({ search: 'blue' })).items.map((s) => s.id)).toEqual(['s2']);
    expect(
      (await catalog.listSkus({ konkName: 'air', prodName: 'belbal', page: 1, limit: 1 }))
        .pagination.total,
    ).toBe(2);
  });
});
