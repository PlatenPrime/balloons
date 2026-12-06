import type {
  CatalogPage,
  ListKonksQuery,
  ListProdsQuery,
  ListSkusQuery,
  ListSkugrsQuery,
} from './catalogPage.js';
import type {
  Konk,
  ManufacturerDaySales,
  Prod,
  Sku,
  Skugr,
  SliceDayMeta,
  SliceDayRunStats,
  SlicePoint,
  SliceRotationMeta,
  StockBand,
} from './types.js';

export type CatalogStore = {
  listKonks(query?: ListKonksQuery): Promise<CatalogPage<Konk>>;
  getKonkByName(name: string): Promise<Konk | null>;
  listProds(query?: ListProdsQuery): Promise<CatalogPage<Prod>>;
  getProdByName(name: string): Promise<Prod | null>;
  listSkus(query?: ListSkusQuery): Promise<CatalogPage<Sku>>;
  getSkuById(id: string): Promise<Sku | null>;
  getSkuByProductId(productId: string): Promise<Sku | null>;
  listSkugrs(query?: ListSkugrsQuery): Promise<CatalogPage<Skugr>>;
  getSkugrById(id: string): Promise<Skugr | null>;
  listStockBands(filter?: { konkName?: string }): Promise<StockBand[]>;
  getStockBandById(id: string): Promise<StockBand | null>;
  updateKonk(konk: Konk): Promise<Konk>;
  deleteKonk(name: string): Promise<boolean>;
  updateProd(prod: Prod): Promise<Prod>;
  deleteProd(name: string): Promise<boolean>;
  updateSku(sku: Sku): Promise<Sku>;
  deleteSku(id: string): Promise<boolean>;
  updateSkugr(skugr: Skugr): Promise<Skugr>;
  deleteSkugr(id: string): Promise<boolean>;
  updateStockBand(band: StockBand): Promise<StockBand>;
  deleteStockBand(id: string): Promise<boolean>;

  /** Minimal seed API for tests / sandbox. */
  seedKonk(konk: Konk): Promise<Konk>;
  seedProd(prod: Prod): Promise<Prod>;
  seedSku(sku: Sku): Promise<Sku>;
  seedSkugr(skugr: Skugr): Promise<Skugr>;
  seedStockBand(band: StockBand): Promise<StockBand>;
};

export type UpsertSlicePointInput = {
  konkName: string;
  productId: string;
  date: Date;
  point: SlicePoint;
};

export type UpsertSliceDayMetaInput = {
  konkName: string;
  date: Date;
  rotationMeta?: SliceRotationMeta | null;
  stats?: SliceDayRunStats | null;
};

export type SliceStore = {
  getPoint(konkName: string, productId: string, date: Date): Promise<SlicePoint | null>;
  upsertPoint(input: UpsertSlicePointInput): Promise<SlicePoint>;
  listPointsForDay(
    konkName: string,
    date: Date,
  ): Promise<Array<{ productId: string; point: SlicePoint }>>;
  listPointsForProductRange(
    konkName: string,
    productId: string,
    from: Date,
    to: Date,
  ): Promise<Array<{ date: Date; point: SlicePoint }>>;
  getDayMeta(konkName: string, date: Date): Promise<SliceDayMeta | null>;
  upsertDayMeta(input: UpsertSliceDayMetaInput): Promise<SliceDayMeta>;
};

export type ManufacturerDaySalesStore = {
  /** Full replace of all prod buckets for one (konk, day). Empty rows clears the day. */
  replaceDay(konkName: string, date: Date, rows: ManufacturerDaySales[]): Promise<void>;
  listByKonkDateRange(konkName: string, from: Date, to: Date): Promise<ManufacturerDaySales[]>;
  /** Rollup rows for one konk × prod over an inclusive date range (sales-series without skugrIds). */
  listByKonkProdDateRange(
    konkName: string,
    prodName: string,
    from: Date,
    to: Date,
  ): Promise<ManufacturerDaySales[]>;
  listByProdDateRange(prodName: string, from: Date, to: Date): Promise<ManufacturerDaySales[]>;
};

export type PageSource = {
  getSkuPageHtml(konk: string, url: string): Promise<string>;
  getSkugrPageHtml(konk: string, url: string): Promise<string>;
};

export type SliceStockMutatedEvent = {
  konkName: string;
  day: Date;
  productId: string;
};

export type OnSliceStockMutated = (event: SliceStockMutatedEvent) => void | Promise<void>;

/** Platform notifications (Telegram in production; mock/no-op in tests). */
export type Notifier = {
  notify(message: string): Promise<void>;
};
