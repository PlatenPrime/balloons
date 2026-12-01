import { createSeededWorld } from '@balloons/memory';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ingestSkugrFillHtml, listSkugrFillPending } from './skugrFill.js';

const fixturesRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../fixtures/pages');

describe('skugrFill', () => {
  it('lists empty-skuId skugrs and fills from fixture HTML', async () => {
    const world = await createSeededWorld({
      konk: { name: 'sharte', title: 'Sharte', url: 'https://sharte.example' },
      skugr: {
        url: 'https://sharte.example/group/1',
        isSliced: true,
        skuIds: [],
      },
    });

    const pending = await listSkugrFillPending({
      konk: 'sharte',
      catalog: world.catalog,
    });
    expect(pending.items).toHaveLength(1);
    expect(pending.items[0]?.skugrId).toBe(world.skugr.id);

    const html = await readFile(join(fixturesRoot, 'sharte/skugr-page.html'), 'utf8');
    const result = await ingestSkugrFillHtml({
      konk: 'sharte',
      skugrId: world.skugr.id,
      html,
      sourceUrl: world.skugr.url,
      catalog: world.catalog,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.productCount).toBe(1);
    expect(result.createdSkuIds).toHaveLength(1);

    const updated = await world.catalog.getSkugrById(world.skugr.id);
    expect(updated?.skuIds).toEqual(result.skuIds);

    const sku = await world.catalog.getSkuById(result.skuIds[0]!);
    expect(sku?.productId).toBe('sharte-801');
  });

  it('rejects URL mismatch', async () => {
    const world = await createSeededWorld({
      konk: { name: 'sharte', title: 'Sharte' },
      skugr: { url: 'https://sharte.example/group/1', skuIds: [] },
    });
    const result = await ingestSkugrFillHtml({
      konk: 'sharte',
      skugrId: world.skugr.id,
      html: '<html></html>',
      sourceUrl: 'https://other.example/x',
      catalog: world.catalog,
    });
    expect(result).toMatchObject({ ok: false, code: 'URL_MISMATCH' });
  });
});
