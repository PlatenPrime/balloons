import type { Db, IndexDescription } from 'mongodb';
import { COLLECTIONS } from './collections.js';

const INDEX_SPECS: Array<{ collection: string; indexes: IndexDescription[] }> = [
  {
    collection: COLLECTIONS.skuSliceMonths,
    indexes: [
      { key: { konkName: 1, productId: 1, month: 1 }, unique: true, name: 'konk_product_month_uq' },
      { key: { konkName: 1, month: 1 }, name: 'konk_month' },
    ],
  },
  {
    collection: COLLECTIONS.skuManufacturerDaySales,
    indexes: [
      { key: { konkName: 1, date: 1, prodName: 1 }, name: 'konk_date_prod' },
      { key: { prodName: 1, date: 1, konkName: 1 }, name: 'prod_date_konk' },
    ],
  },
  {
    collection: COLLECTIONS.skuSliceDayMetas,
    indexes: [{ key: { konkName: 1, date: 1 }, unique: true, name: 'konk_date_uq' }],
  },
  {
    collection: COLLECTIONS.konks,
    indexes: [{ key: { name: 1 }, unique: true, name: 'name_uq' }],
  },
  {
    collection: COLLECTIONS.prods,
    indexes: [{ key: { name: 1 }, unique: true, name: 'name_uq' }],
  },
  {
    collection: COLLECTIONS.skus,
    indexes: [
      { key: { productId: 1 }, unique: true, name: 'productId_uq' },
      { key: { konkName: 1, isInvalid: 1 }, name: 'konk_invalid' },
    ],
  },
  {
    collection: COLLECTIONS.skugrs,
    indexes: [{ key: { konkName: 1, isSliced: 1 }, name: 'konk_sliced' }],
  },
  {
    collection: COLLECTIONS.skuStockBands,
    indexes: [{ key: { 'konk.name': 1 }, name: 'konk_name' }],
  },
  {
    collection: COLLECTIONS.sliceJobs,
    indexes: [
      { key: { id: 1 }, unique: true, name: 'id_uq' },
      { key: { status: 1, leaseExpiresAt: 1, createdAt: 1 }, name: 'claim' },
    ],
  },
  {
    collection: COLLECTIONS.excelJobs,
    indexes: [
      { key: { id: 1 }, unique: true, name: 'id_uq' },
      { key: { status: 1, leaseExpiresAt: 1, createdAt: 1 }, name: 'claim' },
    ],
  },
];

export type EnsureIndexesResult = {
  collections: number;
  created: number;
};

/** Create wh-compatible indexes. Safe to call repeatedly (idempotent). */
export async function ensureIndexes(db: Db): Promise<EnsureIndexesResult> {
  let created = 0;
  for (const spec of INDEX_SPECS) {
    const col = db.collection(spec.collection);
    const result = await col.createIndexes(spec.indexes);
    created += result.length;
  }
  return { collections: INDEX_SPECS.length, created };
}

/**
 * Best-effort ensure for analytics RO URIs. Logs and swallows permission errors
 * so boot does not fail when the live user cannot create indexes.
 */
export async function ensureIndexesBestEffort(
  db: Db,
  log: (message: string) => void = console.warn,
): Promise<EnsureIndexesResult | null> {
  try {
    return await ensureIndexes(db);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log(`ensureIndexes skipped (analytics): ${message}`);
    return null;
  }
}
