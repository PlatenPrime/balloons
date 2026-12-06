import {
  seedKonkRequestSchema,
  seedProdRequestSchema,
  seedSkuRequestSchema,
  seedSkugrRequestSchema,
  seedStockBandRequestSchema,
  stockBandBatchCorrectRequestSchema,
  stockBandDiscoverRequestSchema,
  updateKonkRequestSchema,
  updateProdRequestSchema,
  updateSkuRequestSchema,
  updateSkugrRequestSchema,
  updateStockBandRequestSchema,
} from '@balloons/web-api-client';
import { discoverStockBand } from '@balloons/slice-engine';
import { Router, type Response } from 'express';
import type { AppDeps } from '../deps.js';
import { CATALOG_CACHE_SECONDS, setPrivateCache } from '../http/cache.js';
import { parseWireDate, toWireDate } from '../http/dates.js';
import { asyncHandler, HttpError } from '../http/errors.js';
import { pathParam } from '../http/params.js';
import { requireRangeCap } from '../http/rangeCap.js';
import { serializeSliceJob } from '../serialize.js';

let seedSeq = 0;
function nextSeedId(prefix: string): string {
  seedSeq += 1;
  return `${prefix}-${seedSeq}`;
}

function sendCatalog(res: Response, body: unknown): void {
  setPrivateCache(res, CATALOG_CACHE_SECONDS);
  res.status(200).json(body);
}

function parseOptionalInt(raw: unknown): number | undefined {
  if (typeof raw !== 'string' || raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

function parseCatalogListQuery(query: Record<string, unknown>): {
  page?: number;
  limit?: number;
  search?: string;
} {
  const out: { page?: number; limit?: number; search?: string } = {};
  const page = parseOptionalInt(query.page);
  const limit = parseOptionalInt(query.limit);
  if (page !== undefined) out.page = page;
  if (limit !== undefined) out.limit = limit;
  if (typeof query.search === 'string' && query.search.trim() !== '') out.search = query.search;
  return out;
}

export function createCatalogRouter(deps: AppDeps): Router {
  const router = Router();
  /** Catalog filters / labels — analytics RO when dual DB is on. */
  const catalogRead = deps.analytics.catalog;
  /** Sandbox seed / CRUD / discover — ops (slices URI or memory). */
  const catalogWrite = deps.catalog;

  router.get(
    '/catalog/konks',
    asyncHandler(async (req, res) => {
      const result = await catalogRead.listKonks(parseCatalogListQuery(req.query));
      sendCatalog(res, result);
    }),
  );

  router.get(
    '/catalog/konks/:name',
    asyncHandler(async (req, res) => {
      const item = await catalogRead.getKonkByName(pathParam(req, 'name'));
      if (!item) throw new HttpError(404, 'konk_not_found');
      sendCatalog(res, item);
    }),
  );

  router.post(
    '/catalog/konks',
    asyncHandler(async (req, res) => {
      const body = seedKonkRequestSchema.parse(req.body);
      const item = await catalogWrite.seedKonk({
        id: body.id ?? nextSeedId('konk'),
        name: body.name,
        title: body.title,
        url: body.url,
        imageUrl: body.imageUrl,
        recountDays: body.recountDays,
      });
      res.status(201).json(item);
    }),
  );

  router.put(
    '/catalog/konks/:name',
    asyncHandler(async (req, res) => {
      const body = updateKonkRequestSchema.parse(req.body);
      if (body.name !== pathParam(req, 'name')) throw new HttpError(400, 'name_mismatch');
      const existing = await catalogWrite.getKonkByName(body.name);
      if (!existing) throw new HttpError(404, 'konk_not_found');
      const item = await catalogWrite.updateKonk({ ...body, id: existing.id });
      res.status(200).json(item);
    }),
  );

  router.delete(
    '/catalog/konks/:name',
    asyncHandler(async (req, res) => {
      const ok = await catalogWrite.deleteKonk(pathParam(req, 'name'));
      if (!ok) throw new HttpError(404, 'konk_not_found');
      res.status(200).json({ ok: true as const });
    }),
  );

  router.get(
    '/catalog/prods',
    asyncHandler(async (req, res) => {
      const result = await catalogRead.listProds(parseCatalogListQuery(req.query));
      sendCatalog(res, result);
    }),
  );

  router.get(
    '/catalog/prods/:name',
    asyncHandler(async (req, res) => {
      const item = await catalogRead.getProdByName(pathParam(req, 'name'));
      if (!item) throw new HttpError(404, 'prod_not_found');
      sendCatalog(res, item);
    }),
  );

  router.post(
    '/catalog/prods',
    asyncHandler(async (req, res) => {
      const body = seedProdRequestSchema.parse(req.body);
      const item = await catalogWrite.seedProd({
        id: body.id ?? nextSeedId('prod'),
        name: body.name,
        title: body.title,
        imageUrl: body.imageUrl,
      });
      res.status(201).json(item);
    }),
  );

  router.put(
    '/catalog/prods/:name',
    asyncHandler(async (req, res) => {
      const body = updateProdRequestSchema.parse(req.body);
      if (body.name !== pathParam(req, 'name')) throw new HttpError(400, 'name_mismatch');
      const existing = await catalogWrite.getProdByName(body.name);
      if (!existing) throw new HttpError(404, 'prod_not_found');
      const item = await catalogWrite.updateProd({ ...body, id: existing.id });
      res.status(200).json(item);
    }),
  );

  router.delete(
    '/catalog/prods/:name',
    asyncHandler(async (req, res) => {
      const ok = await catalogWrite.deleteProd(pathParam(req, 'name'));
      if (!ok) throw new HttpError(404, 'prod_not_found');
      res.status(200).json({ ok: true as const });
    }),
  );

  router.get(
    '/catalog/skus',
    asyncHandler(async (req, res) => {
      const base = parseCatalogListQuery(req.query);
      const query = {
        ...base,
        ...(typeof req.query.konkName === 'string' ? { konkName: req.query.konkName } : {}),
        ...(typeof req.query.prodName === 'string' ? { prodName: req.query.prodName } : {}),
        ...(typeof req.query.isInvalid === 'string'
          ? { isInvalid: req.query.isInvalid === 'true' }
          : {}),
      };
      const result = await catalogRead.listSkus(query);
      sendCatalog(res, result);
    }),
  );

  router.get(
    '/catalog/skus/:id',
    asyncHandler(async (req, res) => {
      const item = await catalogRead.getSkuById(pathParam(req, 'id'));
      if (!item) throw new HttpError(404, 'sku_not_found');
      sendCatalog(res, item);
    }),
  );

  router.post(
    '/catalog/skus',
    asyncHandler(async (req, res) => {
      const body = seedSkuRequestSchema.parse(req.body);
      const item = await catalogWrite.seedSku({
        id: body.id ?? nextSeedId('sku'),
        konkName: body.konkName,
        prodName: body.prodName,
        productId: body.productId,
        artikul: body.artikul,
        title: body.title,
        url: body.url,
        imageUrl: body.imageUrl,
        isInvalid: body.isInvalid,
      });
      res.status(201).json(item);
    }),
  );

  router.put(
    '/catalog/skus/:id',
    asyncHandler(async (req, res) => {
      const body = updateSkuRequestSchema.parse(req.body);
      if (body.id !== pathParam(req, 'id')) throw new HttpError(400, 'id_mismatch');
      const existing = await catalogWrite.getSkuById(body.id);
      if (!existing) throw new HttpError(404, 'sku_not_found');
      const item = await catalogWrite.updateSku(body);
      res.status(200).json(item);
    }),
  );

  router.delete(
    '/catalog/skus/:id',
    asyncHandler(async (req, res) => {
      const ok = await catalogWrite.deleteSku(pathParam(req, 'id'));
      if (!ok) throw new HttpError(404, 'sku_not_found');
      res.status(200).json({ ok: true as const });
    }),
  );

  router.get(
    '/catalog/skugrs',
    asyncHandler(async (req, res) => {
      const base = parseCatalogListQuery(req.query);
      const query = {
        ...base,
        ...(typeof req.query.konkName === 'string' ? { konkName: req.query.konkName } : {}),
        ...(typeof req.query.prodName === 'string' ? { prodName: req.query.prodName } : {}),
        ...(typeof req.query.isSliced === 'string'
          ? { isSliced: req.query.isSliced === 'true' }
          : {}),
      };
      const result = await catalogRead.listSkugrs(query);
      sendCatalog(res, result);
    }),
  );

  router.get(
    '/catalog/skugrs/:id',
    asyncHandler(async (req, res) => {
      const item = await catalogRead.getSkugrById(pathParam(req, 'id'));
      if (!item) throw new HttpError(404, 'skugr_not_found');
      sendCatalog(res, item);
    }),
  );

  router.post(
    '/catalog/skugrs',
    asyncHandler(async (req, res) => {
      const body = seedSkugrRequestSchema.parse(req.body);
      const item = await catalogWrite.seedSkugr({
        id: body.id ?? nextSeedId('skugr'),
        konkName: body.konkName,
        prodName: body.prodName,
        title: body.title,
        url: body.url,
        isSliced: body.isSliced,
        skuIds: body.skuIds,
      });
      res.status(201).json(item);
    }),
  );

  router.put(
    '/catalog/skugrs/:id',
    asyncHandler(async (req, res) => {
      const body = updateSkugrRequestSchema.parse(req.body);
      if (body.id !== pathParam(req, 'id')) throw new HttpError(400, 'id_mismatch');
      const existing = await catalogWrite.getSkugrById(body.id);
      if (!existing) throw new HttpError(404, 'skugr_not_found');
      const item = await catalogWrite.updateSkugr(body);
      res.status(200).json(item);
    }),
  );

  router.delete(
    '/catalog/skugrs/:id',
    asyncHandler(async (req, res) => {
      const ok = await catalogWrite.deleteSkugr(pathParam(req, 'id'));
      if (!ok) throw new HttpError(404, 'skugr_not_found');
      res.status(200).json({ ok: true as const });
    }),
  );

  router.get(
    '/catalog/stock-bands',
    asyncHandler(async (req, res) => {
      const filter =
        typeof req.query.konkName === 'string' ? { konkName: req.query.konkName } : undefined;
      const items = await catalogRead.listStockBands(filter);
      sendCatalog(res, { items });
    }),
  );

  router.post(
    '/catalog/stock-bands/discover',
    asyncHandler(async (req, res) => {
      const body = stockBandDiscoverRequestSchema.parse(req.body);
      const band = await catalogWrite.getStockBandById(body.bandId);
      if (!band) throw new HttpError(404, 'stock_band_not_found');
      const dateFrom = parseWireDate(body.dateFrom);
      const dateTo = parseWireDate(body.dateTo);
      requireRangeCap(dateFrom, dateTo, 'discover');
      const result = await discoverStockBand({
        band,
        productIds: body.productIds,
        dateFrom,
        dateTo,
        slices: deps.slices,
      });
      res.status(200).json({
        ...result,
        window: {
          dateFrom: toWireDate(result.window.dateFrom),
          dateTo: toWireDate(result.window.dateTo),
        },
      });
    }),
  );

  router.post(
    '/catalog/stock-bands/batch-correct',
    asyncHandler(async (req, res) => {
      const body = stockBandBatchCorrectRequestSchema.parse(req.body);
      const band = await catalogWrite.getStockBandById(body.bandId);
      if (!band) throw new HttpError(404, 'stock_band_not_found');
      const dateFrom = parseWireDate(body.dateFrom);
      const dateTo = parseWireDate(body.dateTo);
      requireRangeCap(dateFrom, dateTo, 'patch');
      const job = await deps.sliceJobs.create({
        kind: 'stock-band.batch-correct',
        bandId: body.bandId,
        productIds: body.productIds,
        dateFrom,
        dateTo,
      });
      res.status(202).json(serializeSliceJob(job));
    }),
  );

  router.get(
    '/catalog/stock-bands/:id',
    asyncHandler(async (req, res) => {
      const item = await catalogRead.getStockBandById(pathParam(req, 'id'));
      if (!item) throw new HttpError(404, 'stock_band_not_found');
      sendCatalog(res, item);
    }),
  );

  router.post(
    '/catalog/stock-bands',
    asyncHandler(async (req, res) => {
      const body = seedStockBandRequestSchema.parse(req.body);
      const item = await catalogWrite.seedStockBand({
        id: body.id ?? nextSeedId('band'),
        konk: body.konk,
        stockMin: body.stockMin,
        stockMax: body.stockMax,
        normalMax: body.normalMax,
      });
      res.status(201).json(item);
    }),
  );

  router.put(
    '/catalog/stock-bands/:id',
    asyncHandler(async (req, res) => {
      const body = updateStockBandRequestSchema.parse(req.body);
      if (body.id !== pathParam(req, 'id')) throw new HttpError(400, 'id_mismatch');
      const existing = await catalogWrite.getStockBandById(body.id);
      if (!existing) throw new HttpError(404, 'stock_band_not_found');
      const item = await catalogWrite.updateStockBand(body);
      res.status(200).json(item);
    }),
  );

  router.delete(
    '/catalog/stock-bands/:id',
    asyncHandler(async (req, res) => {
      const ok = await catalogWrite.deleteStockBand(pathParam(req, 'id'));
      if (!ok) throw new HttpError(404, 'stock_band_not_found');
      res.status(200).json({ ok: true as const });
    }),
  );

  return router;
}
