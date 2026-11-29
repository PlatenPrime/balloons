import { ObjectId } from 'mongodb';
import type { Db } from 'mongodb';
import { COLLECTIONS } from '../collections.js';
import type {
  KonkDoc,
  ManufacturerDaySalesDoc,
  ProdDoc,
  SkuDoc,
  SkugrDoc,
  SliceDayMetaDoc,
  SliceMonthDoc,
  StockBandDoc,
} from '../mappers.js';

/** Fixed ids for peer-konk fixture pack. */
export const FIXTURE_IDS = {
  konk: new ObjectId('64a000000000000000000001'),
  prod: new ObjectId('64a000000000000000000002'),
  sku: new ObjectId('64a000000000000000000003'),
  skugr: new ObjectId('64a000000000000000000004'),
  band: new ObjectId('64a000000000000000000005'),
} as const;

export async function seedPeerKonkFixtures(db: Db): Promise<void> {
  const month = new Date('2026-07-01T00:00:00.000Z');
  const d14 = new Date('2026-07-14T00:00:00.000Z');
  const d15 = new Date('2026-07-15T00:00:00.000Z');

  await db.collection<KonkDoc>(COLLECTIONS.konks).insertOne({
    _id: FIXTURE_IDS.konk,
    name: 'air',
    title: 'Air',
    url: 'https://example.com',
    imageUrl: '',
    recountDays: [],
  });

  await db.collection<ProdDoc>(COLLECTIONS.prods).insertOne({
    _id: FIXTURE_IDS.prod,
    name: 'sample-prod',
    title: 'Sample Prod',
    imageUrl: '',
  });

  await db.collection<SkuDoc>(COLLECTIONS.skus).insertOne({
    _id: FIXTURE_IDS.sku,
    konkName: 'air',
    prodName: 'sample-prod',
    productId: 'air-P1',
    artikul: 'A1',
    title: 'Sample SKU',
    url: 'https://example.com/product/1',
    imageUrl: '',
    isInvalid: false,
  });

  await db.collection<SkugrDoc>(COLLECTIONS.skugrs).insertOne({
    _id: FIXTURE_IDS.skugr,
    konkName: 'air',
    prodName: 'sample-prod',
    title: 'Sample group',
    url: 'https://example.com/group/1',
    isSliced: true,
    skus: [FIXTURE_IDS.sku],
  });

  await db.collection<StockBandDoc>(COLLECTIONS.skuStockBands).insertOne({
    _id: FIXTURE_IDS.band,
    konk: { name: 'air', title: 'Air' },
    stockMin: 100,
    stockMax: 200,
    normalMax: 50,
  });

  // Present day + -1 day; 2026-07-16 absent (≠ written -1)
  await db.collection<SliceMonthDoc>(COLLECTIONS.skuSliceMonths).insertOne({
    _id: new ObjectId(),
    konkName: 'air',
    productId: 'air-P1',
    month,
    days: {
      '2026-07-14': { stock: 100, price: 10 },
      '2026-07-15': { stock: -1, price: -1 },
    },
  });

  await db.collection<SliceDayMetaDoc>(COLLECTIONS.skuSliceDayMetas).insertOne({
    _id: new ObjectId(),
    konkName: 'air',
    date: d14,
    rotationMeta: { cycleDays: 7, dayIndex: 1, dueCount: 5 },
    stats: { filled: 4, invalid: 1, errorCount: 0 },
  });

  await db.collection<ManufacturerDaySalesDoc>(COLLECTIONS.skuManufacturerDaySales).insertOne({
    _id: new ObjectId(),
    konkName: 'air',
    date: d15,
    prodName: 'sample-prod',
    salesPcs: 30,
    salesUah: 300,
  });
}
