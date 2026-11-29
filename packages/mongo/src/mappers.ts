import type {
  Konk,
  ManufacturerDaySales,
  Prod,
  Sku,
  Skugr,
  SliceDayMeta,
  SlicePoint,
  StockBand,
} from '@balloons/domain';
import { toSliceDate } from '@balloons/domain';
import type { ObjectId } from 'mongodb';
import { idFromObjectId } from './objectId.js';

export type KonkDoc = {
  _id: ObjectId;
  name: string;
  title: string;
  url: string;
  imageUrl?: string;
  recountDays?: string[];
};

export type ProdDoc = {
  _id: ObjectId;
  name: string;
  title: string;
  imageUrl?: string;
};

export type SkuDoc = {
  _id: ObjectId;
  konkName: string;
  prodName: string;
  productId: string;
  artikul?: string;
  title: string;
  url: string;
  imageUrl?: string;
  isInvalid?: boolean;
};

export type SkugrDoc = {
  _id: ObjectId;
  konkName: string;
  prodName: string;
  title: string;
  url: string;
  isSliced?: boolean;
  skus?: Array<ObjectId | string>;
};

export type StockBandDoc = {
  _id: ObjectId;
  konk: { name: string; title: string };
  stockMin: number;
  stockMax: number;
  normalMax: number;
};

export type SliceMonthDoc = {
  _id: ObjectId;
  konkName: string;
  productId: string;
  month: Date;
  days?: Record<string, SlicePoint>;
};

export type SliceDayMetaDoc = {
  _id: ObjectId;
  konkName: string;
  date: Date;
  rotationMeta?: SliceDayMeta['rotationMeta'];
  stats?: SliceDayMeta['stats'];
};

export type ManufacturerDaySalesDoc = {
  _id: ObjectId;
  konkName: string;
  date: Date;
  prodName: string;
  salesPcs: number;
  salesUah: number;
};

export function mapKonk(doc: KonkDoc): Konk {
  return {
    id: idFromObjectId(doc._id),
    name: doc.name,
    title: doc.title,
    url: doc.url,
    imageUrl: doc.imageUrl ?? '',
    recountDays: doc.recountDays ?? [],
  };
}

export function mapProd(doc: ProdDoc): Prod {
  return {
    id: idFromObjectId(doc._id),
    name: doc.name,
    title: doc.title,
    imageUrl: doc.imageUrl ?? '',
  };
}

export function mapSku(doc: SkuDoc): Sku {
  return {
    id: idFromObjectId(doc._id),
    konkName: doc.konkName,
    prodName: doc.prodName,
    productId: doc.productId,
    artikul: doc.artikul ?? '',
    title: doc.title,
    url: doc.url,
    imageUrl: doc.imageUrl ?? '',
    isInvalid: doc.isInvalid ?? false,
  };
}

export function mapSkugr(doc: SkugrDoc): Skugr {
  return {
    id: idFromObjectId(doc._id),
    konkName: doc.konkName,
    prodName: doc.prodName,
    title: doc.title,
    url: doc.url,
    isSliced: doc.isSliced ?? true,
    skuIds: (doc.skus ?? []).map((s) => idFromObjectId(s)),
  };
}

export function mapStockBand(doc: StockBandDoc): StockBand {
  return {
    id: idFromObjectId(doc._id),
    konk: { name: doc.konk.name, title: doc.konk.title },
    stockMin: doc.stockMin,
    stockMax: doc.stockMax,
    normalMax: doc.normalMax,
  };
}

export function mapDayMeta(doc: SliceDayMetaDoc): SliceDayMeta {
  const meta: SliceDayMeta = {
    konkName: doc.konkName,
    date: toSliceDate(doc.date),
  };
  if (doc.rotationMeta !== undefined) meta.rotationMeta = doc.rotationMeta;
  if (doc.stats !== undefined) meta.stats = doc.stats;
  return meta;
}

export function mapManufacturerDaySales(doc: ManufacturerDaySalesDoc): ManufacturerDaySales {
  return {
    konkName: doc.konkName,
    date: toSliceDate(doc.date),
    prodName: doc.prodName,
    salesPcs: doc.salesPcs,
    salesUah: doc.salesUah,
  };
}

export function asSlicePoint(value: unknown): SlicePoint | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as { stock?: unknown; price?: unknown };
  if (typeof v.stock !== 'number' || typeof v.price !== 'number') return null;
  return { stock: v.stock, price: v.price };
}
