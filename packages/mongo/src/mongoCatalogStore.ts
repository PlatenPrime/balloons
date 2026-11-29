import type { CatalogStore, Konk, Prod, Sku, Skugr, StockBand } from '@balloons/domain';
import type { Db, Filter } from 'mongodb';
import { COLLECTIONS } from './collections.js';
import {
  mapKonk,
  mapProd,
  mapSku,
  mapSkugr,
  mapStockBand,
  type KonkDoc,
  type ProdDoc,
  type SkuDoc,
  type SkugrDoc,
  type StockBandDoc,
} from './mappers.js';
import { toStoredObjectId } from './objectId.js';

export function createMongoCatalogStore(db: Db): CatalogStore {
  const konks = db.collection<KonkDoc>(COLLECTIONS.konks);
  const prods = db.collection<ProdDoc>(COLLECTIONS.prods);
  const skus = db.collection<SkuDoc>(COLLECTIONS.skus);
  const skugrs = db.collection<SkugrDoc>(COLLECTIONS.skugrs);
  const bands = db.collection<StockBandDoc>(COLLECTIONS.skuStockBands);

  return {
    async listKonks() {
      const docs = await konks.find({}).toArray();
      return docs.map(mapKonk);
    },
    async getKonkByName(name) {
      const doc = await konks.findOne({ name });
      return doc ? mapKonk(doc) : null;
    },
    async listProds() {
      const docs = await prods.find({}).toArray();
      return docs.map(mapProd);
    },
    async getProdByName(name) {
      const doc = await prods.findOne({ name });
      return doc ? mapProd(doc) : null;
    },
    async listSkus(filter) {
      const q: Filter<SkuDoc> = {};
      if (filter?.konkName !== undefined) q.konkName = filter.konkName;
      if (filter?.isInvalid !== undefined) q.isInvalid = filter.isInvalid;
      const docs = await skus.find(q).toArray();
      return docs.map(mapSku);
    },
    async getSkuById(id) {
      const doc = await skus.findOne({ _id: toStoredObjectId(id) });
      return doc ? mapSku(doc) : null;
    },
    async getSkuByProductId(productId) {
      const doc = await skus.findOne({ productId });
      return doc ? mapSku(doc) : null;
    },
    async listSkugrs(filter) {
      const q: Filter<SkugrDoc> = {};
      if (filter?.konkName !== undefined) q.konkName = filter.konkName;
      if (filter?.isSliced !== undefined) q.isSliced = filter.isSliced;
      const docs = await skugrs.find(q).toArray();
      return docs.map(mapSkugr);
    },
    async getSkugrById(id) {
      const doc = await skugrs.findOne({ _id: toStoredObjectId(id) });
      return doc ? mapSkugr(doc) : null;
    },
    async listStockBands(filter) {
      const q: Filter<StockBandDoc> =
        filter?.konkName !== undefined
          ? ({ 'konk.name': filter.konkName } as Filter<StockBandDoc>)
          : {};
      const docs = await bands.find(q).toArray();
      return docs.map(mapStockBand);
    },
    async getStockBandById(id) {
      const doc = await bands.findOne({ _id: toStoredObjectId(id) });
      return doc ? mapStockBand(doc) : null;
    },
    async updateStockBand(band) {
      const _id = toStoredObjectId(band.id);
      const result = await bands.findOneAndUpdate(
        { _id },
        {
          $set: {
            konk: band.konk,
            stockMin: band.stockMin,
            stockMax: band.stockMax,
            normalMax: band.normalMax,
          },
        },
        { returnDocument: 'after' },
      );
      if (!result) throw new Error(`StockBand not found: ${band.id}`);
      return mapStockBand(result);
    },
    async deleteStockBand(id) {
      const result = await bands.deleteOne({ _id: toStoredObjectId(id) });
      return result.deletedCount === 1;
    },
    async seedKonk(konk: Konk) {
      const _id = toStoredObjectId(konk.id);
      await konks.replaceOne(
        { _id },
        {
          name: konk.name,
          title: konk.title,
          url: konk.url,
          imageUrl: konk.imageUrl,
          recountDays: konk.recountDays,
        },
        { upsert: true },
      );
      return mapKonk({
        _id,
        name: konk.name,
        title: konk.title,
        url: konk.url,
        imageUrl: konk.imageUrl,
        recountDays: konk.recountDays,
      });
    },
    async seedProd(prod: Prod) {
      const _id = toStoredObjectId(prod.id);
      await prods.replaceOne(
        { _id },
        {
          name: prod.name,
          title: prod.title,
          imageUrl: prod.imageUrl,
        },
        { upsert: true },
      );
      return mapProd({
        _id,
        name: prod.name,
        title: prod.title,
        imageUrl: prod.imageUrl,
      });
    },
    async seedSku(sku: Sku) {
      const _id = toStoredObjectId(sku.id);
      await skus.replaceOne(
        { _id },
        {
          konkName: sku.konkName,
          prodName: sku.prodName,
          productId: sku.productId,
          artikul: sku.artikul,
          title: sku.title,
          url: sku.url,
          imageUrl: sku.imageUrl,
          isInvalid: sku.isInvalid,
        },
        { upsert: true },
      );
      return mapSku({
        _id,
        konkName: sku.konkName,
        prodName: sku.prodName,
        productId: sku.productId,
        artikul: sku.artikul,
        title: sku.title,
        url: sku.url,
        imageUrl: sku.imageUrl,
        isInvalid: sku.isInvalid,
      });
    },
    async seedSkugr(skugr: Skugr) {
      const _id = toStoredObjectId(skugr.id);
      const skuObjectIds = skugr.skuIds.map(toStoredObjectId);
      await skugrs.replaceOne(
        { _id },
        {
          konkName: skugr.konkName,
          prodName: skugr.prodName,
          title: skugr.title,
          url: skugr.url,
          isSliced: skugr.isSliced,
          skus: skuObjectIds,
        },
        { upsert: true },
      );
      return mapSkugr({
        _id,
        konkName: skugr.konkName,
        prodName: skugr.prodName,
        title: skugr.title,
        url: skugr.url,
        isSliced: skugr.isSliced,
        skus: skuObjectIds,
      });
    },
    async seedStockBand(band: StockBand) {
      const _id = toStoredObjectId(band.id);
      await bands.replaceOne(
        { _id },
        {
          konk: band.konk,
          stockMin: band.stockMin,
          stockMax: band.stockMax,
          normalMax: band.normalMax,
        },
        { upsert: true },
      );
      return mapStockBand({
        _id,
        konk: band.konk,
        stockMin: band.stockMin,
        stockMax: band.stockMax,
        normalMax: band.normalMax,
      });
    },
  };
}
