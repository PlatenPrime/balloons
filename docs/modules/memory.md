# `@balloons/memory`

In-memory adapters for domain ports. **Default** for unit/integration tests, CI, and local api when Mongo URIs are unset.

Phase 7+ dual persistence (live RO analytics / local RW slices) lives in [`mongo.md`](./mongo.md). Engine and reporting stay port-based; composition swaps adapters.

## API

- `createInMemoryCatalogStore()` — `CatalogStore` (full update/delete for konks/prods/skus/skugrs/stock-bands)
- `createInMemorySliceStore({ onSliceStockMutated? })` — `SliceStore`; normalizes dates via `toSliceDate`; fires the mutation hook after `upsertPoint`; supports `listPointsForProductRange`
- `createInMemoryManufacturerDaySalesStore()` — `ManufacturerDaySalesStore` (replace day / list by konk or prod range)
- `createSeededWorld(input?)` — factory that seeds Konk/Prod/Sku/Skugr/StockBand, optional points, and empty `sales` store

Persistence is process-local `Map`s only.
