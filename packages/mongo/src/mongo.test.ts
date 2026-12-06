import { isInvalidSlicePoint, toSliceDate } from '@balloons/domain';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from './collections.js';
import { ensureIndexes, ensureIndexesBestEffort } from './ensureIndexes.js';
import { FIXTURE_IDS, seedPeerKonkFixtures } from './fixtures/seedPeerKonk.js';
import { createMongoCatalogStore } from './mongoCatalogStore.js';
import { createMongoCatalogStoreRo } from './mongoCatalogStoreRo.js';
import { createMongoManufacturerDaySalesStore } from './mongoManufacturerDaySalesStore.js';
import { createMongoManufacturerDaySalesStoreRo } from './mongoManufacturerDaySalesStoreRo.js';
import { createMongoSliceStore } from './mongoSliceStore.js';
import { createMongoSliceStoreRo } from './mongoSliceStoreRo.js';
import { toSliceMonthDate, toSliceMonthDayKey } from './monthKeys.js';
import { startTestMongo, type TestMongo } from './testMongo.js';
import { AnalyticsWriteBannedError } from './writeBan.js';

describe('@balloons/mongo adapters', () => {
  let mongo: TestMongo;

  beforeEach(async () => {
    mongo = await startTestMongo();
    await seedPeerKonkFixtures(mongo.db);
  });

  afterEach(async () => {
    await mongo.stop();
  });

  describe('RO catalog / slices / sales', () => {
    it('reads catalog entities and maps skugr ObjectIds to skuIds', async () => {
      const catalog = createMongoCatalogStoreRo(mongo.db);
      const konks = await catalog.listKonks();
      expect(konks.items).toHaveLength(1);
      expect(konks.pagination.total).toBe(1);
      expect(konks.items[0]?.name).toBe('air');

      const sku = await catalog.getSkuByProductId('air-P1');
      expect(sku?.id).toBe(FIXTURE_IDS.sku.toHexString());

      const groups = await catalog.listSkugrs({ isSliced: true });
      expect(groups.items[0]?.skuIds).toEqual([FIXTURE_IDS.sku.toHexString()]);

      const bands = await catalog.listStockBands({ konkName: 'air' });
      expect(bands[0]?.stockMin).toBe(100);
    });

    it('reads points; absent day key is null (not -1)', async () => {
      const slices = createMongoSliceStoreRo(mongo.db);
      const d14 = new Date('2026-07-14T12:00:00.000Z');
      const d15 = new Date('2026-07-15T12:00:00.000Z');
      const d16 = new Date('2026-07-16T12:00:00.000Z');

      await expect(slices.getPoint('air', 'air-P1', d14)).resolves.toEqual({
        stock: 100,
        price: 10,
      });
      const invalid = await slices.getPoint('air', 'air-P1', d15);
      expect(invalid).toEqual({ stock: -1, price: -1 });
      expect(isInvalidSlicePoint(invalid)).toBe(true);
      await expect(slices.getPoint('air', 'air-P1', d16)).resolves.toBeNull();

      const listed = await slices.listPointsForDay('air', d14);
      expect(listed).toEqual([{ productId: 'air-P1', point: { stock: 100, price: 10 } }]);

      const ranged = await slices.listPointsForProductRange('air', 'air-P1', d14, d16);
      expect(ranged).toHaveLength(2);
      expect(ranged[0]?.date).toEqual(toSliceDate(d14));
    });

    it('reads day-meta and manufacturer sales', async () => {
      const slices = createMongoSliceStoreRo(mongo.db);
      const sales = createMongoManufacturerDaySalesStoreRo(mongo.db);
      const d14 = new Date('2026-07-14T00:00:00.000Z');
      const d15 = new Date('2026-07-15T00:00:00.000Z');

      const meta = await slices.getDayMeta('air', d14);
      expect(meta?.rotationMeta?.dueCount).toBe(5);
      expect(meta?.stats?.filled).toBe(4);

      const rows = await sales.listByKonkDateRange('air', d15, d15);
      expect(rows).toEqual([
        {
          konkName: 'air',
          date: d15,
          prodName: 'sample-prod',
          salesPcs: 30,
          salesUah: 300,
        },
      ]);
    });

    it('bans all write paths on analytics adapters', async () => {
      const catalog = createMongoCatalogStoreRo(mongo.db);
      const slices = createMongoSliceStoreRo(mongo.db);
      const sales = createMongoManufacturerDaySalesStoreRo(mongo.db);
      const day = new Date('2026-07-14T00:00:00.000Z');

      await expect(catalog.seedKonk({} as never)).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(catalog.seedProd({} as never)).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(catalog.seedSku({} as never)).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(catalog.seedSkugr({} as never)).rejects.toBeInstanceOf(
        AnalyticsWriteBannedError,
      );
      await expect(catalog.seedStockBand({} as never)).rejects.toBeInstanceOf(
        AnalyticsWriteBannedError,
      );
      await expect(catalog.updateKonk({} as never)).rejects.toBeInstanceOf(
        AnalyticsWriteBannedError,
      );
      await expect(catalog.deleteKonk('x')).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(catalog.updateProd({} as never)).rejects.toBeInstanceOf(
        AnalyticsWriteBannedError,
      );
      await expect(catalog.deleteProd('x')).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(catalog.updateSku({} as never)).rejects.toBeInstanceOf(
        AnalyticsWriteBannedError,
      );
      await expect(catalog.deleteSku('x')).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(catalog.updateSkugr({} as never)).rejects.toBeInstanceOf(
        AnalyticsWriteBannedError,
      );
      await expect(catalog.deleteSkugr('x')).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(catalog.updateStockBand({} as never)).rejects.toBeInstanceOf(
        AnalyticsWriteBannedError,
      );
      await expect(catalog.deleteStockBand('x')).rejects.toBeInstanceOf(AnalyticsWriteBannedError);

      await expect(
        slices.upsertPoint({
          konkName: 'air',
          productId: 'air-P1',
          date: day,
          point: { stock: 1, price: 1 },
        }),
      ).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(
        slices.upsertDayMeta({ konkName: 'air', date: day, stats: null }),
      ).rejects.toBeInstanceOf(AnalyticsWriteBannedError);
      await expect(sales.replaceDay('air', day, [])).rejects.toBeInstanceOf(
        AnalyticsWriteBannedError,
      );
    });
  });

  describe('local RW', () => {
    it('upserts point into month doc without wiping other days', async () => {
      const slices = createMongoSliceStore(mongo.db);
      const d14 = new Date('2026-07-14T00:00:00.000Z');
      const d16 = new Date('2026-07-16T00:00:00.000Z');

      await slices.upsertPoint({
        konkName: 'air',
        productId: 'air-P1',
        date: d16,
        point: { stock: 40, price: 10 },
      });

      await expect(slices.getPoint('air', 'air-P1', d14)).resolves.toEqual({
        stock: 100,
        price: 10,
      });
      await expect(slices.getPoint('air', 'air-P1', d16)).resolves.toEqual({
        stock: 40,
        price: 10,
      });

      const monthDoc = await mongo.db.collection(COLLECTIONS.skuSliceMonths).findOne({
        konkName: 'air',
        productId: 'air-P1',
        month: toSliceMonthDate(d16),
      });
      expect(monthDoc?.days?.['2026-07-14']).toEqual({ stock: 100, price: 10 });
      expect(monthDoc?.days?.[toSliceMonthDayKey(d16)]).toEqual({ stock: 40, price: 10 });
    });

    it('fires onSliceStockMutated after upsertPoint', async () => {
      const onSliceStockMutated = vi.fn();
      const slices = createMongoSliceStore(mongo.db, { onSliceStockMutated });
      const day = new Date('2026-07-17T15:00:00.000Z');
      await slices.upsertPoint({
        konkName: 'air',
        productId: 'air-P1',
        date: day,
        point: { stock: -1, price: -1 },
      });
      expect(onSliceStockMutated).toHaveBeenCalledWith({
        konkName: 'air',
        day: toSliceDate(day),
        productId: 'air-P1',
      });
    });

    it('merges day-meta and clears with null', async () => {
      const slices = createMongoSliceStore(mongo.db);
      const day = new Date('2026-07-20T00:00:00.000Z');

      await slices.upsertDayMeta({
        konkName: 'air',
        date: day,
        rotationMeta: { cycleDays: 7, dayIndex: 0, dueCount: 3 },
      });
      const withStats = await slices.upsertDayMeta({
        konkName: 'air',
        date: day,
        stats: { filled: 2, invalid: 1, errorCount: 0 },
      });
      expect(withStats.rotationMeta?.dueCount).toBe(3);
      expect(withStats.stats?.filled).toBe(2);

      const cleared = await slices.upsertDayMeta({
        konkName: 'air',
        date: day,
        rotationMeta: null,
      });
      expect(cleared.rotationMeta).toBeUndefined();
      expect(cleared.stats?.filled).toBe(2);
    });

    it('replaceDay clears then inserts manufacturer rows', async () => {
      const sales = createMongoManufacturerDaySalesStore(mongo.db);
      const day = new Date('2026-07-15T00:00:00.000Z');

      await sales.replaceDay('air', day, [
        { konkName: 'air', date: day, prodName: 'sample-prod', salesPcs: 10, salesUah: 100 },
        { konkName: 'air', date: day, prodName: 'other', salesPcs: 5, salesUah: 50 },
      ]);
      let rows = await sales.listByKonkDateRange('air', day, day);
      expect(rows).toHaveLength(2);

      const scoped = await sales.listByKonkProdDateRange('air', 'sample-prod', day, day);
      expect(scoped).toHaveLength(1);
      expect(scoped[0]?.prodName).toBe('sample-prod');
      expect(scoped[0]?.salesPcs).toBe(10);

      await sales.replaceDay('air', day, []);
      rows = await sales.listByKonkDateRange('air', day, day);
      expect(rows).toHaveLength(0);
    });

    it('ensureIndexes creates wh-compatible indexes idempotently', async () => {
      const first = await ensureIndexes(mongo.db);
      expect(first.collections).toBeGreaterThan(0);
      expect(first.created).toBeGreaterThan(0);

      const second = await ensureIndexes(mongo.db);
      expect(second.collections).toBe(first.collections);

      const monthIndexes = await mongo.db.collection(COLLECTIONS.skuSliceMonths).indexes();
      expect(monthIndexes.some((idx) => idx.name === 'konk_product_month_uq')).toBe(true);
      expect(monthIndexes.some((idx) => idx.name === 'konk_month')).toBe(true);

      const salesIndexes = await mongo.db.collection(COLLECTIONS.skuManufacturerDaySales).indexes();
      expect(salesIndexes.some((idx) => idx.name === 'konk_date_prod')).toBe(true);

      const logs: string[] = [];
      const bestEffort = await ensureIndexesBestEffort(mongo.db, (m) => logs.push(m));
      expect(bestEffort).not.toBeNull();
      expect(logs).toEqual([]);
    });

    it('seeds catalog and updates/deletes entities including stock bands', async () => {
      const catalog = createMongoCatalogStore(mongo.db);
      const seeded = await catalog.seedKonk({
        id: 'konk-local',
        name: 'latex',
        title: 'Latex',
        url: 'https://latex.example',
        imageUrl: '',
        recountDays: [],
      });
      expect(seeded.id).toHaveLength(24);
      expect(await catalog.getKonkByName('latex')).toMatchObject({ name: 'latex' });

      const updatedKonk = await catalog.updateKonk({
        ...seeded,
        title: 'Latex Updated',
      });
      expect(updatedKonk.title).toBe('Latex Updated');

      const prod = await catalog.seedProd({
        id: 'prod-local',
        name: 'latex-prod',
        title: 'Latex Prod',
        imageUrl: '',
      });
      expect((await catalog.updateProd({ ...prod, title: 'LP' })).title).toBe('LP');

      const sku = await catalog.seedSku({
        id: 'sku-local',
        konkName: 'latex',
        prodName: 'latex-prod',
        productId: 'latex-P9',
        artikul: 'A9',
        title: 'Latex SKU',
        url: '',
        imageUrl: '',
        isInvalid: false,
      });
      expect((await catalog.updateSku({ ...sku, isInvalid: true })).isInvalid).toBe(true);

      const skugr = await catalog.seedSkugr({
        id: 'skugr-local',
        konkName: 'latex',
        prodName: 'latex-prod',
        title: 'Latex Group',
        url: '',
        isSliced: true,
        skuIds: [sku.id],
      });
      expect((await catalog.updateSkugr({ ...skugr, isSliced: false })).isSliced).toBe(false);

      const band = await catalog.seedStockBand({
        id: 'band-local',
        konk: { name: 'latex', title: 'Latex' },
        stockMin: 10,
        stockMax: 20,
        normalMax: 5,
      });
      const updated = await catalog.updateStockBand({
        ...band,
        stockMin: 12,
      });
      expect(updated.stockMin).toBe(12);
      expect(await catalog.deleteStockBand(band.id)).toBe(true);
      expect(await catalog.getStockBandById(band.id)).toBeNull();

      expect(await catalog.deleteSkugr(skugr.id)).toBe(true);
      expect(await catalog.deleteSku(sku.id)).toBe(true);
      expect(await catalog.deleteProd(prod.name)).toBe(true);
      expect(await catalog.deleteKonk(seeded.name)).toBe(true);
      expect(await catalog.getKonkByName('latex')).toBeNull();
    });
  });
});
