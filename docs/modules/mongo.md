# `@balloons/mongo`

MongoDB adapters for domain ports. Document shapes match `btw-wh-server` (peer-konk collections only).

## Env (api composition)

| URI                   | Mode   | Stores                                                                |
| --------------------- | ------ | --------------------------------------------------------------------- |
| `ANALYTICS_MONGO_URI` | **RO** | catalog / slices / manufacturer sales (`*Ro` factories; writes throw) |
| `SLICES_MONGO_URI`    | **RW** | full catalog seed + stock bands, slice months/day-meta, `replaceDay`  |
| unset (default)       | memory | `@balloons/memory` — shared ops + analytics refs                      |

Materialize / slice jobs always use **ops** (slices URI or memory). Reports / excel use **analytics**.

See [CUTOVER.md](../CUTOVER.md).

## API

- `connectMongo(uri)` → `{ client, db, close }`
- `createMongoCatalogStore(db)` / `createMongoCatalogStoreRo(db)`
- `createMongoSliceStore(db, { onSliceStockMutated? })` / `createMongoSliceStoreRo(db)`
- `createMongoManufacturerDaySalesStore(db)` / `createMongoManufacturerDaySalesStoreRo(db)`
- `COLLECTIONS` — `konks`, `prods`, `skus`, `skugrs`, `sku_slice_months`, `sku_slice_day_metas`, `sku_manufacturer_day_sales`, `sku_stock_bands`
- Month helpers: `toSliceMonthDate`, `toSliceMonthDayKey` (wh-compatible)

RO write attempts throw `AnalyticsWriteBannedError`.

## Points layout

`sku_slice_months`: one doc per `(konkName, productId, month)`; `days["YYYY-MM-DD"] = { stock, price }`. Absent day key ≠ `{ stock: -1, price: -1 }`.

## Tests

Vitest + `mongodb-memory-server` (or `TEST_MONGO_URI` / `TEST_ANALYTICS_MONGO_URI`). Fixture seeder: peer-konk docs including `-1` and absent keys. No live Atlas in CI.
