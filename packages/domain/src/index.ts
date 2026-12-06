export type {
  Konk,
  Prod,
  Sku,
  Skugr,
  SlicePoint,
  SliceRotationMeta,
  SliceDayRunStats,
  SliceDayMeta,
  StockBandKonk,
  StockBand,
  SlicePointKey,
  ManufacturerDaySales,
} from './types.js';

export type {
  CatalogStore,
  UpsertSlicePointInput,
  UpsertSliceDayMetaInput,
  SliceStore,
  ManufacturerDaySalesStore,
  PageSource,
  SliceStockMutatedEvent,
  OnSliceStockMutated,
  Notifier,
} from './ports.js';

export {
  CATALOG_PAGE_DEFAULT_LIMIT,
  CATALOG_PAGE_MAX_LIMIT,
  buildCatalogPagination,
  collectCatalogPages,
  escapeRegex,
  normalizeCatalogLimit,
  normalizeCatalogPage,
  type CatalogListQuery,
  type CatalogPage,
  type CatalogPagination,
  type ListKonksQuery,
  type ListProdsQuery,
  type ListSkusQuery,
  type ListSkugrsQuery,
} from './catalogPage.js';

export { createNoOpNotifier, createRecordingNotifier } from './notifiers.js';

export {
  DEFAULT_JOB_LEASE_MS,
  type JobLeaseClaimOptions,
  type JobLeaseHeartbeatOptions,
  type JobLeasePatchOptions,
  type JobLeaseStore,
  type LeasedJobDoc,
} from './jobLease.js';

export {
  createInMemoryJobLeaseStore,
  type InMemoryJobLeaseStoreOptions,
} from './inMemoryJobLeaseStore.js';

export {
  toSliceDate,
  toNextKyivSliceDate,
  toOpenKyivSliceDate,
  sliceDateForScenario,
  type SliceDateScenario,
} from './sliceDate.js';

export {
  RANGE_CAP_DISCOVER_DAYS,
  RANGE_CAP_POST_CORRECT_DAYS,
  RANGE_CAP_PATCH_DAYS,
  rangeCapDays,
  inclusiveSliceDaySpan,
  assertRangeCap,
  RangeCapError,
  InvalidDateRangeError,
  type RangeCapKind,
} from './rangeCap.js';

export {
  isValidSliceMetricValue,
  isFullMinusOneStockPrice,
  isFullMinusOneSlicePoint,
  isInvalidSlicePoint,
} from './invalid.js';

export {
  DEFAULT_SCRAPE_PROFILES,
  DEFAULT_SKU_SLICE_REQUEST_JITTER,
  SAMPLE_SKU_SLICE_PROFILE,
  jitterMs,
  resolveScrapeProfile,
  type ChunkConfig,
  type JitterRange,
  type ScrapeProfile,
  type ScrapeRunKind,
  type TierPauseConfig,
} from './scrapeProfiles.js';

export {
  PACK_FLIP_FACTOR_REL_TOL,
  PACK_FLIP_MIN_FACTOR,
  PACK_FLIP_STOCK_REL_TOL,
  PACK_FLIP_VALUE_REL_TOL,
  areSamePriceScale,
  decidePackFlipPatchesForSeries,
  detectInversePackFlip,
  detectPriceOnlyPackFlip,
  isUsablePackFlipPoint,
  nearestIntegerFactor,
  readPackFlipPoint,
  rescaleToNeighborScale,
  roundMoney,
  type InversePackFlip,
  type PackFlipSeriesDay,
  type PackFlipSeriesDecision,
  type PriceOnlyPackFlip,
} from './packFlipDetect.js';

export {
  fixtureManifestSchema,
  fixtureSlotSchema,
  parseFixtureManifest,
  safeParseFixtureManifest,
  type FixtureManifest,
  type FixtureSlot,
} from './fixtures/manifestSchema.js';

export {
  SLICE_ROTATION_BY_KONK,
  filterProductsForSliceRotation,
  getProductRotationBucket,
  getSliceRotationDayIndex,
  isProductDueForSliceRotation,
  resolveSliceRotationConfig,
  resolveSliceRotationInfo,
  stableStringBucket,
  type ResolveSliceRotationConfigOptions,
  type SliceRotationConfig,
  type SliceRotationInfo,
} from './sliceRotation.js';
