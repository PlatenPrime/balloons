# CUTOVER — dual persistence & writer switch

**Steady state: active.** Phases 0–11 закрыты; фазовый [`ROADMAP.md`](./ROADMAP.md) — **архив**.  
**Phase 12 writer cutover — deferred:** не планируется, пока нет **явного нового Go**. До тех пор **wh остаётся единственным writer** months/rollup; balloons analytics читает live **read-only**.

Источники коллекций: `btw-wh-server` (`sku_slice_months`, `sku_manufacturer_day_sales`, …).

---

## 1. Цели

1. **Сейчас (steady state):** analytics balloons читает **живую** Mongo **read-only**; ops-срезы в balloons живут только в **локальной** Mongo (sandbox, не прод); memory — default для unit/CI. Прод-срезы и materialize — в `btw-wh-server`.
2. **Отложено (Phase 12, только по явному Go):** один writer months + materialize в balloons; wh slice cron/compensation writers выключены по runbook. Не выполнять без отдельного решения.

---

## 2. Dual DB model

| Env                    | Назначение                                     | Режим                                       |
| ---------------------- | ---------------------------------------------- | ------------------------------------------- |
| `ANALYTICS_MONGO_URI`  | Live Atlas (или согласованный dump)            | **RO** — reports, catalog filters           |
| `SLICES_MONGO_URI`     | Local Docker / local Mongo                     | **RW** — slice points, day-meta, local seed |
| (unset / test default) | `@balloons/memory`                             | In-process Maps                             |
| Test analytics         | MongoMemoryServer / `TEST_ANALYTICS_MONGO_URI` | Seeded fixtures, no live network in CI      |

Composition (`apps/api`): reporting ports → analytics URI; slice-engine ports → slices URI.  
Никогда не направлять `replaceDay` / `upsertPoint` / materialize на analytics (live) client, пока нет явного cutover Go.

```text
btw-wh-server ──writes──► Live Atlas
                              ▲
                              │ RO only
                         balloons analytics

balloons slice-engine ──RW──► Local Mongo (sandbox only)
```

---

## 3. Safe read-only collections (live)

Peer-konk only. **Не** использовать `btrade_*` / sharik как baseline.

| Collection                   | Use in balloons                                   |
| ---------------------------- | ------------------------------------------------- |
| `konks`                      | Catalog filters, labels                           |
| `skus`                       | Catalog, selection, excel targets                 |
| `skugrs`                     | Groups, drill, filters                            |
| `sku_slice_months`           | Stock/price history; Node compute when needed     |
| `sku_manufacturer_day_sales` | Sales series / pies **without** skugrIds (prefer) |
| `sku_stock_bands`            | Band config (read); ops edits stay local          |
| `sku_slice_day_metas`        | Day run health (read)                             |

**Ignore for comparison baseline:** `btrade_slice_months`, `btrade_manufacturer_day_sales`, warehouse collections.

---

## 4. Write ban (current steady state)

Balloons **must not** write to live (пока нет явного cutover Go):

- `sku_slice_months`
- `sku_slice_day_metas`
- `sku_manufacturer_day_sales`
- live `konks` / `skus` / `skugrs` / `sku_stock_bands` (catalog mutations)

WH owns writers via: nightly sku-slices cron, compensation cron, Air client PUT/PATCH, pack-flip / band-spike / post-corrections, materialize after stock mutation.

Local sandbox may write freely to its own DB; that data is **not** prod truth until a future cutover migrate/switch (if ever Go’d).

---

## 5. Adapter map

| Port                        | Analytics (live RO)      | Slices (local RW)        | Memory (tests) |
| --------------------------- | ------------------------ | ------------------------ | -------------- |
| `CatalogStore`              | read (+ no seed to live) | optional local seed/CRUD | yes            |
| `SliceStore`                | read-only methods        | full upsert/list/meta    | yes            |
| `ManufacturerDaySalesStore` | `list*` only             | local `replaceDay` ok    | yes            |
| Stock bands                 | read                     | local CRUD               | yes            |

Implemented in `@balloons/mongo` (`createMongo*Ro` / `createMongo*`). Analytics writes throw `AnalyticsWriteBannedError`. Api composition: `deps.analytics` vs ops `deps.catalog|slices|sales` — see [`docs/modules/mongo.md`](./modules/mongo.md).

Engine unchanged: swap adapters in composition only. Also RO-read `prods` (required by `CatalogStore`).

---

## 6. Performance notes (reads)

- Prefer `sku_manufacturer_day_sales` for manufacturer pies and konk×prod sales without `skugrIds` (`listByKonkProdDateRange`).
- Months scan for stock series, skugr-filtered sales, selection pies — keep range caps.
- Analytics connect uses `readPreference: primaryPreferred` and a 10s server selection timeout; prefer an RO DB user in `ANALYTICS_MONGO_URI`.
- Local `SLICES_MONGO_URI` runs `ensureIndexes` on boot. Live analytics does not create indexes (they already exist in WH; `createIndexes` would write and can block API boot).
- GET catalog / reports set `Cache-Control: private, max-age=…` (catalog 60s, reports 30s).
- Do not rematerialize against live from balloons without explicit cutover Go.

### p95 budgets (Phase 10)

Measure with `node scripts/bench-report-p95.mjs` (memory seed always; set `ANALYTICS_MONGO_URI` + `BENCH_BASE_URL` for live/dump). Targets for default demo range ≤31d:

| Route / surface                        | Target p95 |
| -------------------------------------- | ---------- |
| `GET /reports/sales-series` (no skugr) | ≤ 500 ms   |
| `GET /reports/stock-series`            | ≤ 800 ms   |
| `GET /reports/manufacturers-pie`       | ≤ 400 ms   |
| `GET /reports/prod-konks-pie`          | ≤ 400 ms   |
| `GET /reports/selection-pie`           | ≤ 1200 ms  |
| `GET /reports/konk-prod-groups`        | ≤ 1000 ms  |
| `GET /catalog/konks`, `/catalog/skus`  | ≤ 150 ms   |

Materialize / `replaceDay` only on ops (local slices URI or memory) until an explicit cutover Go.

---

## 7. Phase 12 — writer cutover runbook (deferred)

**Не выполнять** без отдельного явного Go. Checklist ниже — справочник на будущее.

- [ ] Freeze window согласован (ops + wh owners)
- [ ] Backup / snapshot live CI collections
- [ ] Writer flag ON in balloons; composition points slices URI → shared live
- [ ] Verify **one** writer: balloons upsert + materialize; wh cron **off**
- [ ] Smoke: day run, compensation, pack-flip, band-spike, analytics charts
- [ ] Rollback: flag OFF + restore wh cron; balloons slices URI → local again
- [ ] Update this doc + ROADMAP Phase 12 checkboxes
- [ ] Declare cutover: wh-isolation lifted only for agreed cutover edits

**Rollback triggers:** dual writers detected; materialize divergence; prolonged scrape abort.

---

## 8. Out of scope here

- Prod deploy topology (hosting) — separate ops decision.
- Warehouse / grabo / btrade pipelines — never in balloons.
- Changing wh schema «под balloons» before an explicit cutover Go — forbidden (`wh-isolation`).
- Active phase sequencing — closed; see ROADMAP STATUS.
