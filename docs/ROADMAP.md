# ROADMAP balloons

## STATUS: CLOSED (archive)

Фазовый план **закрыт**. Phases **0–11** выполнены и зафиксированы чекбоксами ниже.

- **Phase 12 (writer cutover) — deferred:** не в активном плане. Прод-срезы остаются в `btw-wh-server`; balloons **не** становится writer live months/rollup, пока нет **явного нового Go**.
- **Дальше:** развитие **analytics** (API + `web-analytics`) на live RO Mongo — пошагово, без этого фазового порядка, или по новым roadmap’ам позже.
- Этот файл — **исторический reference** (архитектура, DoD фаз). Чекбоксы Phase 12 не открывать к исполнению. Persist/write-ban — [`docs/CUTOVER.md`](./CUTOVER.md).

Источники поведения (не копипаст): `btw-wh-server` (домен/коллекции) и CI-часть `btw-wh/web` (UX). Склад / grabo / btrade / sharik baseline в balloons **не входят**.

---

## 0. Назначение продукта

`balloons` — отдельный продукт **конкурентной разведки**:

1. Сбор и коррекция **срезов** остатков/цен SKU конкурентов (код/sandbox в репо; **прод-срезы** пока на WH).
2. **Отчёты** (JSON sales/charts + Excel) на сырье срезов — **текущий фокус** разработки.
3. Ops-UI срезов + Analytics-UI + Chrome extension для client-ingest.

Склад остаётся в `btw-wh-server` и **не входит** в balloons.

### Dual persistence (steady state)

| Поток          | База                                       | Режим                                                         |
| -------------- | ------------------------------------------ | ------------------------------------------------------------- |
| **Analytics**  | Live Mongo (Atlas)                         | **Read-only**; в тестах — test Mongo URI                      |
| **Slices ops** | Local Mongo (`LOCAL_MONGODB_URI` / Docker) | Read/write sandbox (не прод)                                  |
| **Cutover**    | Shared live + writer flag                  | **Deferred** — только по явному Go; до этого WH = sole writer |

Пока `btw-wh-server` проводит срезы, balloons **не пишет** в live-коллекции months / day-meta / manufacturer rollup / live catalog. Детали — [`docs/CUTOVER.md`](./CUTOVER.md).

**Writer cutover:** переключение writer/прод с `btw-wh-server` на balloons — Phase 12 в этом архиве, **отложено** до явного нового Go. Не следующий шаг после Phase 11.

---

## 1. Нерушимые правила

| Правило                    | Смысл                                                                                                                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| wh-isolation               | Пока не объявлен cutover (явный Go), `btw-wh-server` не правим «под balloons». Прод-срезы и materialize только там.                                                                                                                        |
| no-prod-deploy             | balloons не деплоим в прод до явного решения.                                                                                                                                                                                              |
| dual-mongo                 | Analytics = **RO live** Mongo; slices = **local** Mongo sandbox. Write в live months/rollup/catalog **запрещён**, пока нет явного cutover Go.                                                                                              |
| fixtures-first             | Packs схематично моделируют разметку страниц; на них пишем/тестируем парсеры. Реальный HTML товара — из характеристик каталога / ingest. Живой HTML вручную — только чтобы обновить packs при поломке парсинга. CI — только disk fixtures. |
| one-api-two-fronts         | Один Node API-процесс (срезы+отчёты); два фронта: `web-slices`, `web-analytics`.                                                                                                                                                           |
| design-system-before-depth | Глубокий UX (Phase 8–9) опирается на shared `packages/ui` (Phase 6), чтобы не переписывать примитивы дважды.                                                                                                                               |
| peer-konk-only             | Comparison = konk↔konk / selected competitor SKUs. Никогда sharik / btrade / warehouse / `btradeAnalog` как baseline.                                                                                                                      |
| ci-bar                     | `format:check` + `lint` + `build` + `typecheck` + `test:run` на каждый PR; покрытие логики тестами.                                                                                                                                        |
| docs-with-code             | Модуль/API/frontend → сразу `docs/modules` / `docs/api` / `docs/frontend`.                                                                                                                                                                 |
| no-real-telegram-in-tests  | Уведомления только моки.                                                                                                                                                                                                                   |

---

## 2. Целевая архитектура

### 2.1 Monorepo layout

```
balloons/
  apps/
    api/                 # Express: HTTP + job runtimes
    web-slices/          # Vite+React — ops срезов
    web-analytics/       # Vite+React — отчёты/графики
    extension/           # Chrome MV3 client-ingest
  packages/
    domain/              # типы, порты, sliceDate, -1, pack-flip detect, scrape profiles
    memory/              # InMemory* store + factories (unit tests / default CI)
    mongo/               # Phase 7+: Mongo adapters (RO live + local RW)
    ui/                  # Phase 6+: HeroUI + tokens + shells (оба фронта)
    browser/             # HTML parsers + StockFetcher registry
    slice-engine/        # run/compensation/corrections/client-ingest
    reporting/           # rollup + aggregates + excel builders
    web-api-client/      # typed fetch + Zod DTO (оба фронта; extension по необходимости)
  fixtures/
    pages/
      <konk>/
        manifest.json
        sku-page.html
        skugr-page.html
        ...
  docs/
    ROADMAP.md
    CUTOVER.md
    modules/
    api/
    frontend/
  .github/workflows/ci.yml
  .cursor/rules/
```

### 2.2 Порты (зависимости наружу)

```text
PageSource.getSkuPageHtml(konk, url) / getSkugrPageHtml(konk, url) -> html
CatalogStore  — Konk / Prod / Sku / Skugr (read + seed/CRUD)
SliceStore    — точки stock/price по (konk, productId, date) + day-meta
ManufacturerDaySalesStore — replaceDay / list ranges (rollup)
onSliceStockMutated({ konk, day, ... }) — хук после записи точек
```

Адаптеры:

- Ранние: `FixturePageSource`, `InMemory*`, in-process rollup handler.
- Phase 7+: `Mongo*` **без смены engine** — composition выбирает RO live vs local RW vs memory по env.

### 2.3 Dual DB wiring (цель Phase 7)

```text
ANALYTICS_MONGO_URI  → RO Catalog / Slice read / ManufacturerDaySales read / stock-bands read
SLICES_MONGO_URI     → local RW SliceStore (+ optional local catalog seed)
(default / tests)    → @balloons/memory
```

Reporting и `web-analytics` читают analytics URI.  
`slice-engine` / `web-slices` пишут только в slices URI.  
Materialize после мутаций — **только** на local path; никогда против live RO.

### 2.4 Изоляция нагрузки в одном процессе

| Работа                                           | Где                                            |
| ------------------------------------------------ | ---------------------------------------------- |
| HTTP API                                         | main                                           |
| Slice jobs (scrape, compensation, batch-correct) | main, async I/O, отдельная очередь `sliceJobs` |
| Excel build                                      | `worker_threads`, очередь `excelJobs`          |
| JSON charts/sales                                | main; тяжёлый CPU → job                        |

Две очереди не блокируют друг друга на уровне планирования.

### 2.5 Улучшения относительно wh-server

- Stock dispatch в `browser`, не в каталоге SKU.
- Client-ingest **для всех konk** с первого дизайна API.
- Один модуль `sliceDate` с явными функциями под cron / compensation / client-open.
- Rollup через порт мутаций, не прямой import «отчётного» HTTP-модуля.
- Новый konk = config + parser + fixture pack (без копипасты runner).
- Два отдельных Vite-фронта вместо одного SPA со складом; общий `web-api-client` + с Phase 6 общий `packages/ui`.
- Dual persistence: аналитика на live RO; ops-срезы в sandbox; writer cutover deferred.

Ориентир поведения: домены sku-slices / slices / browser / slice-compensation / sku-stock-bands / sku-reporting / excel-jobs / apitasks в wh; CI-экраны `btw-wh/web` → пересборка в `web-slices` / `web-analytics`.

### 2.6 Frontend surface

Инвентарь экранов = CI-паритет с `btw-wh` **без** склада / grabo / btrade / sharik. Comparison = **peer konk only**. Детали маршрутов — `docs/frontend/*`.

#### `apps/web-slices` (ops)

| Область                         | Назначение                                                      |
| ------------------------------- | --------------------------------------------------------------- |
| Auth                            | Login; JWT; later roles (Phase 11)                              |
| Catalog                         | Konks / prods / skugrs / competitor-skus (+ detail); CRUD здесь |
| Day slices                      | Статус дня, invalid points, запуск/poll `sliceJobs`             |
| Corrections                     | Compensation, post-corrections (через `sliceJobs`)              |
| Pack-flips / band-spike / bands | Discover → preview/apply; stock-bands CRUD + batch-correct      |
| Client-ingest                   | Panel на konk (generic); bridge с extension                     |

#### `apps/web-analytics` (reports)

| Область         | Назначение                                                   |
| --------------- | ------------------------------------------------------------ |
| Sales / stock   | Time series по konk+prod[+skugr]                             |
| Statistics      | Manufacturer pie/stats + drill prod/skugr                    |
| Comparison      | Across konks для prod; selected SKUs                         |
| Excel           | Kind-specific forms + job center; только CI kinds            |
| Catalog filters | Read-only справочники через API (CRUD остаётся в web-slices) |

#### `apps/extension`

Chrome MV3: capture HTML → balloons API (generic konk), JWT/bridge из web-slices.

**UI (цель с Phase 6):** shared HeroUI + tokens в `packages/ui`; URL-driven filters; async jobs с poll/toast; primary CTA на странице, secondary в меню (не header-action overflow как в wh).

### 2.7 Performance principles

- Analytics: secondary read preference / отдельный RO Mongo user, где доступно.
- Pies и sales **без** `skugrIds` — из `sku_manufacturer_day_sales` (rollup), не полный months scan.
- URL-state; `hasRun` / explicit submit — только для дорогих discover (pack-flips, band-spike, selection comparison).
- Charts: fetch когда фильтры валидны; route-level skeletons; TanStack Query `staleTime` по kind.
- Единые Excel form atoms (не параллельные wizard + dialogs как в wh).
- Virtualized tables на больших discover / invalid списках.
- Short TTL / cache headers на стабильный catalog; coalesced materialize **только local**.
- Cross-app deep links: ops day ↔ analytics filters.

---

## 3. Fixture pack — общий формат

Путь: `fixtures/pages/<konk>/`.

### 3.1 `manifest.json` (контракт)

```json
{
  "konk": "air",
  "slots": [
    {
      "id": "sku-page",
      "file": "sku-page.html",
      "meta": { "url": "https://example/product/1", "productId": "P1" },
      "expected": { "stock": 10, "price": 99.5, "artikul": "A1" }
    },
    {
      "id": "skugr-page",
      "file": "skugr-page.html",
      "meta": { "url": "https://example/group/1" },
      "expected": { "products": [{ "productId": "P1", "url": "...", "title": "..." }] }
    }
  ]
}
```

Cart/AJAX konk may set `meta.responses` → companion JSON under the pack.

### 3.2 Обязательные слоты (минимум)

| Slot id      | Назначение                                                                 |
| ------------ | -------------------------------------------------------------------------- |
| `sku-page`   | Карточка → `{ stock, price, artikul?, title?, productId?, packSize? }`     |
| `skugr-page` | Листинг группы → список product refs (`productId`, optional `url`/`title`) |

### 3.3 Расширяемые слоты

`oos-page`, `waf-blocked-page`, `invalid-html-page`, `pack-variant-page`, …

### 3.4 Правила

- CI читает только фикстуры; live fetch в CI запрещён.
- `expected` — source of truth для golden-тестов парсера.
- Реальные HTML кладутся, когда готовы наборы «в одном формате на конкурента».

---

## 4. Стек и CI

**API / packages:** Node `>=26`, TypeScript strict, Express 5, Zod, Vitest, Prettier, ESLint.  
**Front:** Vite + React + TS + TanStack Query + React Router + Zod + react-hook-form; Tailwind; с Phase 6 — **HeroUI** через `packages/ui`.  
**Shared front:** `packages/web-api-client` — typed fetch + Zod DTO; `packages/ui` — design system.  
**Persist (Phase 7+):** `mongodb` driver / adapters в `packages/mongo`; unit engine — memory.  
**Scripts (root):** `ci` = `format:check && lint && build && typecheck && test:run` (`typecheck` после `build`); `dev` = api + оба фронта (`concurrently`); также `dev:api`, `dev:web-slices`, `dev:web-analytics`.  
**CI:** GitHub Actions, Node 26, `npm ci` → `npm run ci`.  
**Rules:** `.cursor/rules` — модульность, docs, dto, tests, telegram mocks.

---

## 5. Фазы разработки

Не прыгать через фазу; у каждой фазы есть **DoD**; чекбоксы обновлять здесь при завершении.

### Phase 0 — Scaffold репозитория

**Цель:** пустой каркас, зелёный CI, без доменной логики.

**Сделать:**

- [x] npm workspaces (`apps/*`, `packages/*`)
- [x] TS / ESLint / Prettier / Vitest root
- [x] `apps/api` health `GET /health` → 200
- [x] `.github/workflows/ci.yml`
- [x] `.cursor/rules/` (project, docs, dto, tests, telegram, general)
- [x] `docs/ROADMAP.md` (этот документ)
- [x] README: как поднять локально, что balloons ≠ wh

**DoD:** `npm run ci` зелёный; wh-server не изменён.

**Не делать:** Mongo, парсеры, фронты, cron.

---

### Phase 1 — Domain + ports + memory + fixture schema

**Цель:** контракты данных и тестовый контур без парсеров конкурентов.

**Сделать:**

- [x] `packages/domain`: типы `Sku`, `Skugr`, `Konk`, `Prod`, slice point `{ stock, price }`, day-meta, stock-band
- [x] Порты: `CatalogStore`, `SliceStore`, `PageSource`, `onSliceStockMutated`
- [x] `sliceDate` API с именованными сценариями (open/next/compensation)
- [x] Семантика `-1`, helpers invalid
- [x] `packages/memory`: in-memory stores + factories
- [x] Zod/JSON schema для `fixtures/pages/<konk>/manifest.json`
- [x] Dummy pack `fixtures/pages/_sample/` для проверки загрузчика
- [x] Тесты memory + schema + sliceDate
- [x] `docs/modules/domain.md`, `docs/modules/fixtures.md`

**DoD:** in-memory мир SKU/групп/точек в тестах; манифест валидируется; Mongo нет.

---

### Phase 2 — Browser parsers (fixture-driven)

**Цель:** из HTML слота достаём stock/price (и listing), konk за konk.

**Сделать:**

- [x] Интерфейс `parseSkuPage(html, ctx) → { stock, price, ... }`
- [x] Интерфейс `parseSkugrPage(html, ctx) → products[]`
- [x] Registry по `konk`
- [x] `FixturePageSource` читает pack с диска
- [x] Подключение реальных packs: `air`, `balun`, `dojdevik`, `yumin`, `sharte`, `perfect`, `svbum`, `partymall` (+ `_sample`)
- [x] `fetchKonkPageData({ konk, url, type })` + FixtureTransport / StageError black-box stages
- [x] Golden tests: `expected` ↔ `fetchKonkPageData` / parsers
- [x] Порт сложной логики из wh осознанно (не слепой copy)
- [x] `docs/modules/browser.md`

**DoD:** для каждого поставленного konk зелёные golden-тесты на `sku-page` (и `skugr-page`, если слот есть). Live HTTP выключен.

**Rejected в packs:** `yumi` (deprecated), `sharik` / btrade baseline.

---

### Phase 3 — Slice engine на моках

**Цель:** полный контур среза/коррекций/client-ingest без HTTP UI и без Mongo.

**Сделать:**

- [x] `runSliceForKonk({ konk, day })`: catalog → urls → PageSource → parser → SliceStore
- [x] Skip already-valid; write `-1` на soft-fail; abort policy из config
- [x] Throttle profiles (можно no-op delay в тестах)
- [x] Day-meta stats
- [x] Compensation runner
- [x] Pack-flip detect + preview/apply
- [x] Band-spike discover + RTL correct; stock-bands CRUD in-memory + batch-correct
- [x] Client-ingest: `listPending` + `ingestHtml` — **generic**, не только air
- [x] `sliceJobs` очередь (create/poll/cancel) in-process
- [x] Хук `onSliceStockMutated`
- [x] Тесты + `docs/modules/slice-engine.md`

**DoD:** сценарий «прогон дня по фикстурам → точки → pending/PUT → pack-flip/band preview» покрыт тестами.

---

### Phase 4 — Reporting

**Цель:** продажи/агрегаты/Excel на memory срезах.

**Сделать:**

- [x] Materialize manufacturer day sales
- [x] Wire `onSliceStockMutated` → materialize (+ coalesce для батч-ingest)
- [x] JSON aggregates (контракты близки к wh API)
- [x] Excel builders + `excelJobs` + `worker_threads`
- [x] Тесты + `docs/modules/reporting.md`

**DoD:** rollup сходится с ручным расчётом; Excel job в worker; sliceJobs планируются независимо.

**Блокер для Phase 5.0 reports/excel и 5.3:** без закрытых Phase 4 **и** Phase 4.1 analytics-фронт и report-роуты не начинать.

---

### Phase 4.1 — Reporting test gap (corrective)

**Цель:** довести покрытие `@balloons/reporting` до паритета с публичной поверхностью Phase 4. Новый product-код не писать — только тесты.

**Сделать:**

- [x] `salesMath` + coalesce read-path: null gaps в sequence; delivery; `computePersistedDaySales` + `recountDays`; `coalesceSlicePointsAlongDates` (`-1`/дыры не обновляют carry)
- [x] materialize: multi-SKU → multi-prod buckets; empty day → `replaceDay([])`; `materializeManufacturerDaySalesDateRange`
- [x] schedule coalesce: trailing dirty re-run (re-schedule while `running`); `flushScheduledMaterialize` до idle
- [x] JSON aggregates: sku by-date/range, skugr daily/skus-sales, konk-prod groups, stock series, sales series with `skugrIds`, manufacturers-pie, prod-konks-pie + `excludeKonks`, selection pie (skuIds + selectAll); miss/empty resolve → null/empty где контракт требует
- [x] excel: ≥3 kinds сверх `sku-one-sales` (`sku-konk-sales`, `sku-skugr-stock`, `sku-selection-sales`); ExcelJS sheet/content smoke
- [x] `excelJobs`: cancel queued/running; failed build → `failed`; `getFile` only when `ready`
- [x] worker: один тест через `createExcelJobQueue({ workerUrl → dist/.../excelJobWorker.js })` после `tsc` (не eval Worker)

**DoD:** перечисленные ветки зелёные в `test:run`; Phase 5.0 не стартовать до закрытия 4.1.

**Блокер:** Phase 5.0 (reports/excel routers) и 5.3 — только после DoD Phase 4.1.

---

### Phase 5 — HTTP API + два фронта + extension

**Цель:** человеком управляемый **трёхсоставной** продукт локально (api + web-slices + web-analytics; extension для ingest).  
Не прыгать через подфазы 5.0 → 5.4. Общий DoD Phase 5 = сумма DoD подфаз.

Ориентир UX: CI-поверхность `btw-wh/web` (пересборка, не копипаст). Документы: `docs/api/*`, `docs/frontend/*`.

#### Phase 5.0 — API surface

**Precondition:** DoD Phase 4 + Phase 4.1 (reporting test gap).

**Цель:** HTTP над memory/engine/reporting; CORS под два origin.

**Сделать:**

- [x] JWT auth + in-memory users
- [x] CORS под origins `web-slices` и `web-analytics`
- [x] Routers: catalog, slices (day/run/corrections/ingest), sliceJobs, stock-bands / pack-flips / band-spike, reports, excel-jobs, browser-debug
- [x] `packages/web-api-client` (typed client + Zod DTO)
- [x] API integration smoke (supertest)
- [x] `docs/api/*`

**DoD:** smoke по ключевым роутам на memory; оба фронт-origin в CORS; Mongo нет.

#### Phase 5.1 — web-slices scaffold

**Цель:** каркас ops-приложения.

**Сделать:**

- [x] Vite + React + TS + TanStack Query + React Router в `apps/web-slices`
- [x] Auth (login) + shell/nav
- [x] Подключение `web-api-client`
- [x] Root scripts `dev:web-slices`; app в `build` / CI
- [x] `docs/frontend/web-slices.md` (маршруты scaffold)

**DoD:** локально login + stub catalog/health page против api.

#### Phase 5.2 — web-slices ops

**Цель:** полный ops-контур срезов в UI.

**Сделать:**

- [x] Catalog: konks / skugrs / competitor-skus (+ detail)
- [x] Day slices status + invalid points; create/poll/cancel `sliceJobs`
- [x] Compensation + post-corrections
- [x] Pack-flips, band-spike, stock-bands (+ discover/batch-correct)
- [x] Client-ingest panel на konk (generic)
- [x] Обновить `docs/frontend/web-slices.md`

**DoD:** прогон дня по фикстурам виден в UI (статус дня / точки / jobs).

#### Phase 5.3 — web-analytics scaffold + reports

**Цель:** второй фронт; отчёты на memory данных (после Phase 4 + 4.1 + 5.0).

**Сделать:**

- [x] Vite scaffold `apps/web-analytics` (тот же стек; свой shell)
- [x] Sales / stock time series
- [x] Statistics (+ prod/skugr drill)
- [x] Comparison (konks / selected skus)
- [x] Excel order / list / download (CI kinds only)
- [x] Root scripts `dev:web-analytics`; app в `build` / CI
- [x] `docs/frontend/web-analytics.md`

**DoD:** отчёт (хотя бы sales + один excel kind) открывается на memory данных против того же api.

#### Phase 5.4 — extension

**Цель:** MV3 client-ingest, generic по konk.

**Сделать:**

- [x] `apps/extension` MV3
- [x] Bridge с JWT / session из web-slices
- [x] Capture HTML → pending/ingest API
- [x] `docs/frontend/extension.md`

**DoD:** capture → pending/ingest через api; UI pending в web-slices обновляется.

**DoD Phase 5 (итог):** локально подняты api + оба web; прогон среза и базовый отчёт видны в UI; extension закрывает ingest-контур. **Закрыто** — старт Phase 6+.

---

### Phase 6 — Design system + app shells

**Precondition:** DoD Phase 5.

**Цель:** один визуальный язык для обоих фронтов; убрать дублирующие примитивы; заложить бренд balloons (не клон фиолетового wh).

**Сделать:**

- [x] `packages/ui` — HeroUI + Tailwind tokens + typography
- [x] Layout primitives: `AppShell`, sidebar, page header, table shell, filter bar, banners, dialogs
- [x] Chart wrappers (общие для analytics; опционально ops detail charts)
- [x] Миграция `web-slices` и `web-analytics` на `@balloons/ui` (роуты без смены контрактов)
- [x] `docs/frontend/design-system.md`

**DoD:** оба app выглядят как один продукт; локальные `Button`/`Field`/shell-дубли удалены или thin wrappers над `packages/ui`. **Закрыто.**

---

### Phase 7 — Dual persistence

**Precondition:** DoD Phase 5 (Phase 6 может идти параллельно по UI, но composition Mongo — эта фаза). Детали — [`docs/CUTOVER.md`](./CUTOVER.md).

**Цель:** analytics читает **живую** Mongo RO; slices ops пишут в **локальную** Mongo; memory остаётся для unit/CI по умолчанию.

**Сделать:**

- [x] `packages/mongo` — adapters к тем же портам
- [x] RO live: catalog read, slice points/day-meta read, `ManufacturerDaySalesStore` read, stock-bands read  
      (`konks`, `skus`, `skugrs`, `sku_slice_months`, `sku_manufacturer_day_sales`, `sku_stock_bands`, `sku_slice_day_metas`)
- [x] Local RW: полный `SliceStore` (+ day-meta); optional local catalog seed для ops
- [x] Composition: `ANALYTICS_MONGO_URI` + `SLICES_MONGO_URI`; default memory
- [x] Reporting / analytics API → analytics URI; slice-engine → slices URI only
- [x] Запрет write-path в live (нет upsert/replaceDay/materialize на analytics client)
- [x] Tests: RO adapters + document fixtures на test Mongo; local adapters; engine на memory/local
- [x] Обновить `docs/modules/memory.md`, `docs/modules/mongo.md`, `docs/api/README.md`, `docs/CUTOVER.md`

**DoD:** `web-analytics` показывает ряды с live (или согласованного dump URI); `web-slices` день/jobs на local; в live — нулевые writes от balloons. **Закрыто** (live/dump smoke — env `ANALYTICS_MONGO_URI` / `SLICES_MONGO_URI`).

**Safe RO (live):** peer-konk collections выше. **Не** использовать `btrade_*` как baseline.

---

### Phase 8 — Analytics product UX (live data)

**Precondition:** Phase 6 (shell) + Phase 7 (live RO reads) желательны; минимум — Phase 7 для реальных данных.

**Цель:** современный удобный analytics UX = паритет сценариев wh `/sku/sales|stock-comparison|statistics*|comparison*|excel`, сразу оптимальнее wh.

**Сделать:**

- [x] Date toolbars, entity selects (konk/prod/skugr), summary metrics
- [x] Sales + stock charts; pie + table; statistics drill → prod → skugr
- [x] Comparison: tabs + session query restore; multi-SKU select (не CSV)
- [x] Excel: kind-specific forms (не raw JSON textarea) + job list/poll/cancel/download
- [x] Optional drill pages для `sku-by-date` / `sku-range` где нужно
- [x] Prefetch drill-down; Query `staleTime` по kind; product empty/error/skeleton
- [x] Обновить `docs/frontend/web-analytics.md`

**DoD:** оператор на live данных проходит sales → statistics drill → comparison → excel без debug-UI; btrade/grabo отсутствуют. **Закрыто.**

---

### Phase 9 — Slices ops product UX (local DB)

**Precondition:** Phase 6 + Phase 7 local RW.

**Цель:** ops как продукт, не debug panel; паритет wh `/sku/konks|skugrs|competitor-skus|sku-slices|pack-flips|band-spike|stock-bands` + ingest.

**Сделать:**

- [x] Полноценный catalog CRUD (не только seed); Prods UI; SKU/skugr detail
- [x] Day monitor; invalid table; jobs; compensation / post-corrections
- [x] `hasRun` для дорогих discover; range caps (93d discover / 31d post-correct / 366d patch)
- [x] Pack-flips / band-spike / stock-bands UX; primary CTA на странице
- [x] Client-ingest + extension polish; deep-link slices → corrections
- [x] Обновить `docs/frontend/web-slices.md`, `docs/frontend/extension.md`

**DoD:** полный ops-день на local Mongo выглядит и ощущается как продукт. **Закрыто.**

---

### Phase 9.5 — Visual rebuild

**Precondition:** Phase 8 и Phase 9 закрыты. Phase 10 не стартует, пока DoD 9.5 не закрыт.

**Цель:** оба фронта выглядят как один современный продукт. Тёмная тема — палитра референса (чёрное поле, янтарь, циан, маджента, жёлтый, красный). Светлая — те же оттенки без свечения. HeroUI v3 (Apache-2.0) остаётся: ограничение лицензии нет, кастрация была в самодельных нативных контролах.

**Сделать:**

- [x] Вписать фазу и решение «HeroUI остаётся, примитивы — его компоненты» в `docs/frontend/design-system.md`
- [x] Тёмные токены референса в `packages/ui/src/styles.css`, включая `--overlay`, `--border`, `--field-background`, radius
- [x] Светлые токены из тех же hue, с контрастом текста и акцента
- [x] Geist + Geist Mono вместо IBM Plex
- [x] Boot theme = dark, если в storage пусто (`balloons.ui.theme`)
- [x] Убрать голубое стекло и ambient-градиент; панели solid + hairline
- [x] `SeriesChart` / `PieChartCard`: спектр референса, свой холст, ось, сетка, тултип; stock — area
- [x] `AppShell`: группы, иконки, неон-метка активного пункта, сайдбар сворачивается до иконок
- [x] Верхняя полоса: breadcrumbs, контекст, тема, выход
- [x] Снять `max-w-6xl` с data-страниц; узкая колонка только у логина и коротких форм
- [x] Мобильный drawer с теми же группами
- [x] `Button` на HeroUI (primary / secondary / danger), внешний API кита сохранён
- [x] Поля на HeroUI Input / Select / Textarea / Autocomplete; нативного `<select>` в продукте нет
- [x] Таблица: липкая шапка, hover строки, выравнивание чисел, пустое состояние слотом
- [x] Card, Metric, Badge, Tabs, Skeleton, dialog на HeroUI; подтверждение на delete и опасный apply
- [x] Toast на poll / cancel / download; баннер остаётся для ошибок формы
- [x] `QueryState`: заголовок, одна фраза, одно действие
- [x] Фильтры аналитики: календарь диапазона, segmented 7d/30d/MTD, Select сущностей
- [x] Sales: тулбар, метрики, график на ширину холста
- [x] Stock: тот же каркас, серия area
- [x] Statistics и drill: крошки, пай в спектре, ранжированная таблица, chart и table рядом
- [x] SKU by date и SKU range: тот же каркас drill, konk/sku в шапке
- [x] Comparison: табы в шапке, SKU через множественный выбор, режимы различимы
- [x] Excel: kind карточками, форма в панели, задачи со статус-чипами и действиями в строке
- [x] Оба логина: тёмная карточка продукта, без подзаголовка про JWT
- [x] Навигация slices: Catalog / Monitor / Corrections; Health вне основного меню
- [x] Списки каталога: создание и правка в drawer, не формой под таблицей
- [x] Деталки: шапка, секции, опасная зона отдельно
- [x] Day slices: метрики дня, Run / Compensation / Cancel, точки и invalid вкладками, правка точки в drawer. Jobs, pack-flips, band-spike, stock-bands в каркасе тулбар → действие → таблица → подтверждение
- [x] Health — статус-карточка, не JSON. Попап расширения на тех же токенах. Проход роутов, доки, тесты, `format:check` + lint + build + typecheck + `test:run`

**DoD:** тёмная тема читается как референс; светлая — та же семья без неона; в продукте нет нативного `<select>` и колонки `max-w-6xl`; оба приложения делят один шелл и один кит; контракты роутов и API те же. **Закрыто.**

---

### Phase 10 — Performance & convenience

**Precondition:** Phase 7 + осмысленный UX Phase 8/9 + DoD Phase 9.5.

**Цель:** быстрый сервис на live reads и больших таблицах.

**Сделать:**

- [x] Индексы/запросы months + rollup как в wh; rollup-first для sales без `skugrIds`
- [x] Catalog/report short TTL cache или cache headers
- [x] Virtualized tables (invalid / discover / large catalogs)
- [x] Cross-app deep links (ops day ↔ analytics filters)
- [x] Измерить и зафиксировать p95 на ключевых report routes (`docs/modules` или CUTOVER)
- [x] Secondary read preference / RO user где применимо

**DoD:** зафиксированные p95; большие таблицы не фризят UI; materialize только local. **Закрыто.**

---

### Phase 11 — Platform hardening

**Precondition:** Phase 8–9 (продуктовый UX).

**Цель:** роли, уведомления, масштабирование jobs, каналы заполнения.

**Сделать:**

- [x] Roles: admin / editor / viewer (sidebar + API gating)
- [x] TG notifications: порт + mock в тестах → optional live
- [x] Multi-instance job lease
- [x] Rotation buckets per konk
- [x] Skugr fill client channel (extension)

**DoD:** роли работают в обоих UI; platform-чеклист выше закрыт или явно перенесён с причиной. **Закрыто.**

---

### Phase 12 — Cutover writer — **DEFERRED**

**Статус:** не в активном плане. Фазовый ROADMAP закрыт после Phase 11. Выполнять **только** после отдельного явного Go + runbook в [`docs/CUTOVER.md`](./CUTOVER.md).

**Цель (когда/если Go):** balloons — единственный writer `sku_slice_months` + materialize; WH slice cron off.

**Сделать (справочник, не backlog текущего спринта):**

- [ ] Cutover writer flag; один writer months / rollup
- [ ] Switch `SLICES_MONGO_URI` → shared live (или migrate local → shared)
- [ ] Снять write-ban в composition; RO analytics может совпасть с writer URI
- [ ] Согласованное отключение wh sku-slices cron / compensation writers
- [ ] Rollback plan в CUTOVER.md проверен
- [ ] wh-isolation: правки wh только по runbook cutover

**DoD (когда/если Go):** один writer months; runbook выполнен; прод-срезы идут из balloons.

---

## 6. Карта функционала wh → balloons

| Область wh                           | Фаза balloons                                           |
| ------------------------------------ | ------------------------------------------------------- |
| slices config/utils                  | 1–3                                                     |
| browser parsers / stock              | 2–3                                                     |
| sku-slices cron/run/day-meta/months  | 3 + 5.0/5.2 (UI) + 7 local; **12** writer deferred      |
| slice-compensation                   | 3 + 5.2 + 9                                             |
| sku-stock-bands + band-spike         | 3 + 5.2 + 9                                             |
| client air ingest → generic          | 3 + 5.0/5.2/5.4 + 9                                     |
| apitasks slice kinds                 | 3 + 5.0/5.2 (`sliceJobs`) + 11 lease                    |
| sku-reporting rollup                 | 4 + 4.1; live RO read Phase 7; writer Phase 12 deferred |
| sku-sales/chart reports              | 4 + 4.1 + 5.0/5.3 + **7 RO** + **8** UX                 |
| excel-jobs (sku kinds only)          | 4 + 4.1 + 5.0/5.3 + **8** forms                         |
| CI design system / shells            | **6** + **9.5** visual rebuild                          |
| Performance / virtualization         | **10**                                                  |
| Roles / TG / skugr-fill              | **11**                                                  |
| btrade-slices / sharik product_rests | **rejected** — peer konk only                           |
| skugrs fill / grabo sync             | Phase 11 (fill) / grabo **never**                       |
| warehouse excel/apitasks             | **никогда** в balloons                                  |

---

## 7. Backlog (вне закрытых фаз)

Идеи без слота — сюда. Фазовый порядок больше не ведёт работу; новые планы — отдельно.

- [ ] Excel `includeImages` embedding (API принимает флаг; embedding TBD)
- [ ] Chrome Web Store packaging / fixed extension id
- [ ] Live `PageSource` (не fixture) для ops scrape — отдельное решение vs WH ownership
- [ ] Auth SSO / refresh tokens beyond JWT demo user

---

## 8. Порядок движения (архив)

Фазовый порядок **завершён** на Phase 11. Ниже — историческая последовательность (все пункты 2–9 done; 10 deferred).

1. Этот ROADMAP — архив; cutover — `docs/CUTOVER.md` (steady state + deferred runbook).
2. Phases **0 → 5.4** — **done** (трёхсоставной MVP на memory).
3. **Phase 6** — design system (`packages/ui` / HeroUI) — **done**.
4. **Phase 7** — dual persistence (analytics RO live + slices local) — **done**.
5. **Phase 8** — analytics product UX на live — **done**.
6. **Phase 9** — slices ops product UX на local — **done**.
7. **Phase 9.5** — visual rebuild — **done**.
8. **Phase 10** — performance & convenience — **done**.
9. **Phase 11** — platform (roles, TG, lease, fill) — **done**.
10. **Phase 12** — writer cutover — **deferred** (только явный новый Go + runbook; не активный следующий шаг).

**Сейчас:** фокус на analytics (server + client) поверх live RO; прод-срезы на WH; без фазового ROADMAP или по новым roadmap’ам позже.
