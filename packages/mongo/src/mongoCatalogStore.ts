import {
  buildCatalogPagination,
  escapeRegex,
  normalizeCatalogLimit,
  normalizeCatalogPage,
  type CatalogStore,
  type Konk,
  type ListKonksQuery,
  type ListProdsQuery,
  type ListSkusQuery,
  type ListSkugrsQuery,
  type Prod,
  type Sku,
  type Skugr,
  type StockBand,
} from '@balloons/domain';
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

function titleSearchFilter(search: string | undefined): Filter<{ title: string }> | undefined {
  const trimmed = search?.trim();
  if (!trimmed) return undefined;
  return { title: { $regex: escapeRegex(trimmed), $options: 'i' } };
}

export function createMongoCatalogStore(db: Db): CatalogStore {
  const konks = db.collection<KonkDoc>(COLLECTIONS.konks);
  const prods = db.collection<ProdDoc>(COLLECTIONS.prods);
  const skus = db.collection<SkuDoc>(COLLECTIONS.skus);
  const skugrs = db.collection<SkugrDoc>(COLLECTIONS.skugrs);
  const bands = db.collection<StockBandDoc>(COLLECTIONS.skuStockBands);

  return {
    async listKonks(query: ListKonksQuery = {}) {
      const page = normalizeCatalogPage(query.page);
      const limit = normalizeCatalogLimit(query.limit);
      const q: Filter<KonkDoc> = titleSearchFilter(query.search) ?? {};
      const [docs, total] = await Promise.all([
        konks
          .find(q)
          .sort({ title: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        konks.countDocuments(q),
      ]);
      return { items: docs.map(mapKonk), pagination: buildCatalogPagination(page, limit, total) };
    },
    async getKonkByName(name) {
      const doc = await konks.findOne({ name });
      return doc ? mapKonk(doc) : null;
    },
    async listProds(query: ListProdsQuery = {}) {
      const page = normalizeCatalogPage(query.page);
      const limit = normalizeCatalogLimit(query.limit);
      const q: Filter<ProdDoc> = titleSearchFilter(query.search) ?? {};
      const [docs, total] = await Promise.all([
        prods
          .find(q)
          .sort({ title: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        prods.countDocuments(q),
      ]);
      return { items: docs.map(mapProd), pagination: buildCatalogPagination(page, limit, total) };
    },
    async getProdByName(name) {
      const doc = await prods.findOne({ name });
      return doc ? mapProd(doc) : null;
    },
    async listSkus(query: ListSkusQuery = {}) {
      const page = normalizeCatalogPage(query.page);
      const limit = normalizeCatalogLimit(query.limit);
      const q: Filter<SkuDoc> = {};
      if (query.konkName !== undefined) q.konkName = query.konkName;
      if (query.prodName !== undefined) q.prodName = query.prodName;
      if (query.isInvalid !== undefined) q.isInvalid = query.isInvalid;
      const trimmed = query.search?.trim();
      if (trimmed) {
        const rx = { $regex: escapeRegex(trimmed), $options: 'i' };
        q.$or = [{ title: rx }, { productId: rx }, { artikul: rx }];
      }
      const [docs, total] = await Promise.all([
        skus
          .find(q)
          .sort({ title: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        skus.countDocuments(q),
      ]);
      return { items: docs.map(mapSku), pagination: buildCatalogPagination(page, limit, total) };
    },
    async getSkuById(id) {
      const doc = await skus.findOne({ _id: toStoredObjectId(id) });
      return doc ? mapSku(doc) : null;
    },
    async getSkuByProductId(productId) {
      const doc = await skus.findOne({ productId });
      return doc ? mapSku(doc) : null;
    },
    async listSkugrs(query: ListSkugrsQuery = {}) {
      const page = normalizeCatalogPage(query.page);
      const limit = normalizeCatalogLimit(query.limit);
      const q: Filter<SkugrDoc> = {};
      if (query.konkName !== undefined) q.konkName = query.konkName;
      if (query.prodName !== undefined) q.prodName = query.prodName;
      if (query.isSliced !== undefined) q.isSliced = query.isSliced;
      const titleFilter = titleSearchFilter(query.search);
      if (titleFilter) Object.assign(q, titleFilter);
      const [docs, total] = await Promise.all([
        skugrs
          .find(q)
          .sort({ title: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        skugrs.countDocuments(q),
      ]);
      return { items: docs.map(mapSkugr), pagination: buildCatalogPagination(page, limit, total) };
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
    async updateKonk(konk) {
      const _id = toStoredObjectId(konk.id);
      const result = await konks.findOneAndUpdate(
        { _id },
        {
          $set: {
            name: konk.name,
            title: konk.title,
            url: konk.url,
            imageUrl: konk.imageUrl,
            recountDays: konk.recountDays,
          },
        },
        { returnDocument: 'after' },
      );
      if (!result) throw new Error(`Konk not found: ${konk.name}`);
      return mapKonk(result);
    },
    async deleteKonk(name) {
      const result = await konks.deleteOne({ name });
      return result.deletedCount === 1;
    },
    async updateProd(prod) {
      const _id = toStoredObjectId(prod.id);
      const result = await prods.findOneAndUpdate(
        { _id },
        {
          $set: {
            name: prod.name,
            title: prod.title,
            imageUrl: prod.imageUrl,
          },
        },
        { returnDocument: 'after' },
      );
      if (!result) throw new Error(`Prod not found: ${prod.name}`);
      return mapProd(result);
    },
    async deleteProd(name) {
      const result = await prods.deleteOne({ name });
      return result.deletedCount === 1;
    },
    async updateSku(sku) {
      const _id = toStoredObjectId(sku.id);
      const result = await skus.findOneAndUpdate(
        { _id },
        {
          $set: {
            konkName: sku.konkName,
            prodName: sku.prodName,
            productId: sku.productId,
            artikul: sku.artikul,
            title: sku.title,
            url: sku.url,
            imageUrl: sku.imageUrl,
            isInvalid: sku.isInvalid,
          },
        },
        { returnDocument: 'after' },
      );
      if (!result) throw new Error(`Sku not found: ${sku.id}`);
      return mapSku(result);
    },
    async deleteSku(id) {
      const result = await skus.deleteOne({ _id: toStoredObjectId(id) });
      return result.deletedCount === 1;
    },
    async updateSkugr(skugr) {
      const _id = toStoredObjectId(skugr.id);
      const skuObjectIds = skugr.skuIds.map(toStoredObjectId);
      const result = await skugrs.findOneAndUpdate(
        { _id },
        {
          $set: {
            konkName: skugr.konkName,
            prodName: skugr.prodName,
            title: skugr.title,
            url: skugr.url,
            isSliced: skugr.isSliced,
            skus: skuObjectIds,
          },
        },
        { returnDocument: 'after' },
      );
      if (!result) throw new Error(`Skugr not found: ${skugr.id}`);
      return mapSkugr(result);
    },
    async deleteSkugr(id) {
      const result = await skugrs.deleteOne({ _id: toStoredObjectId(id) });
      return result.deletedCount === 1;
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
