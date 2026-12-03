# `@balloons/mongo`

MongoDB adapters for domain ports. Document shapes match `btw-wh-server` (peer-konk collections only).

## Env (api composition)

| URI                   | Mode   | Stores                                                                                                |
| --------------------- | ------ | ----------------------------------------------------------------------------------------------------- |
| `ANALYTICS_MONGO_URI` | **RO** | catalog / slices / manufacturer sales (`*Ro` factories; writes throw); WH `users` / `roles` for login |
| `SLICES_MONGO_URI`    | **RW** | full catalog CRUD, slice months/day-meta, `replaceDay`                                                |
| unset (default)       | memory | `@balloons/memory` — shared ops + analytics refs                                                      |

Materialize / slice jobs always use **ops** (slices URI or memory). Reports / excel / **GET catalog filters** use **analytics**. Catalog mutations (seed/update/delete, stock-band discover/batch-correct) stay on **ops**.

See [CUTOVER.md](../CUTOVER.md).

## API

- `connectMongo(uri, options?)` → `{ client, db, close }` — options: `dbName`, `readPreference` (analytics uses `primaryPreferred`), `serverSelectionTimeoutMS`
- `ensureIndexes(db)` / `ensureIndexesBestEffort(db)` — wh-compatible indexes. Slices RW runs them on boot. Live analytics does not: indexes already exist in WH, and `createIndexes` is a write that can stall API startup.
- `createMongoCatalogStore(db)` / `createMongoCatalogStoreRo(db)`
- `createMongoSliceStore(db, { onSliceStockMutated? })` / `createMongoSliceStoreRo(db)`
- `createMongoManufacturerDaySalesStore(db)` / `createMongoManufacturerDaySalesStoreRo(db)`
- `createMongoJobLeaseStore(db, { collectionName })` — durable slice/excel job leases (`slice_jobs` / `excel_jobs`)
- `COLLECTIONS` — catalog + `users` / `roles` + months + day-metas + stock-bands + `slice_jobs` / `excel_jobs`
- Month helpers: `toSliceMonthDate`, `toSliceMonthDayKey` (wh-compatible)

RO write attempts throw `AnalyticsWriteBannedError`.

## Indexes (wh-compatible)

| Collection                   | Keys                                                       |
| ---------------------------- | ---------------------------------------------------------- |
| `sku_slice_months`           | unique `(konkName, productId, month)`; `(konkName, month)` |
| `sku_manufacturer_day_sales` | `(konkName, date, prodName)`; `(prodName, date, konkName)` |
| `sku_slice_day_metas`        | unique `(konkName, date)`                                  |
| `konks` / `prods`            | unique `name`                                              |
| `skus`                       | unique `productId`; `(konkName, isInvalid)`                |
| `skugrs`                     | `(konkName, isSliced)`                                     |
| `sku_stock_bands`            | `konk.name`                                                |
| `slice_jobs` / `excel_jobs`  | unique `id`; `(status, leaseExpiresAt, createdAt)`         |

Sales without `skugrIds` uses `listByKonkProdDateRange` (prod pushed into the Mongo filter).

## Points layout

`sku_slice_months`: one doc per `(konkName, productId, month)`; `days["YYYY-MM-DD"] = { stock, price }`. Absent day key ≠ `{ stock: -1, price: -1 }`.

## Tests

Vitest + `mongodb-memory-server` (or `TEST_MONGO_URI` / `TEST_ANALYTICS_MONGO_URI`). Fixture seeder: peer-konk docs including `-1` and absent keys. No live Atlas in CI.
