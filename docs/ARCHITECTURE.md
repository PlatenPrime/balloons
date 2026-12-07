# Архитектура balloons

Входной гайд по устройству репозитория: **зачем** слои, **как** модули связаны, **куда** смотреть при изменениях.  
Детальные контракты портов, роутов и UI — в модульных docs (ссылки в конце).

---

## 1. Что такое balloons

**balloons** — продукт competitive intelligence: собираем у конкурентов дневные срезы стока и цены, считаем продажи из динамики стока, строим отчёты и Excel.

Это **не склад**. Инвентарь, wh-API и прод-writers живут в отдельном репозитории `btw-wh-server`. Balloons читает уже материализованные peer-konk коллекции и (в sandbox) умеет прогонять свой pipeline срезов локально.

**Текущий steady state:**

| Поверхность                           | Данные                                     | Режим                          |
| ------------------------------------- | ------------------------------------------ | ------------------------------ |
| Analytics (`web-analytics` + reports) | Live Mongo (те же коллекции, что пишет WH) | **только чтение**              |
| Ops (`web-slices` + slice jobs)       | Local Mongo / memory                       | RW sandbox, **не прод-истина** |
| Writer cutover (Phase 12)             | —                                          | **отложен** до явного Go       |

Пока нет явного Go, balloons **не пишет** в live months / day-meta / manufacturer rollup / live catalog. Подробности — [CUTOVER.md](./CUTOVER.md).

Фазовый [ROADMAP.md](./ROADMAP.md) — **закрытый архив** (Phases 0–11). Дальше работа ad-hoc или по новым roadmap’ам; чеклист фаз не открывать.

---

## 2. Словарь домена

Смысл сущностей (не полный API типов):

| Понятие                  | Смысл                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| **Konk**                 | Конкурент (сайт). Стабильный ключ — `name`.                                                          |
| **Prod**                 | Производитель / бренд в каталоге.                                                                    |
| **Sku**                  | Карточка товара конкурента. Id вида `{konkLower}-{rawId}`.                                           |
| **Skugr**                | Группа SKU одного konk×prod (листинг); внутри `skuIds[]`.                                            |
| **SlicePoint**           | Наблюдение за один день: `{ stock, price }` для конкретного SKU.                                     |
| **ManufacturerDaySales** | Материализованный rollup продаж за день по konk×prod (из дельт стока).                               |
| **`-1`**                 | Sentinel «мягкий провал / нет usable метрики». Невалидная точка: отсутствует или stock/price = `-1`. |

**Peer-konk only.** Сравнение и baseline — только конкурент ↔ конкурент (или выбранные competitor SKU).  
Не использовать как baseline: sharik, `product_rests`, btrade, warehouse, `btradeAnalog`. Не добавлять sharik/yumi pipelines «для склада».

Типы, порты, `sliceDate`, scrape profiles — [modules/domain.md](./modules/domain.md).

---

## 3. Слои монорепо: идея, а не список папок

Репозиторий — npm workspaces: `apps/*` (запускаемое) и `packages/*` (библиотеки). Главный принцип:

> **Домен и движки говорят только с портами. Куда реально пишут/читают данные — решает composition root в API.**

```mermaid
flowchart TB
  subgraph apps [Apps]
    WA[web-analytics]
    WS[web-slices]
    EXT[extension]
    API[apps/api]
  end

  subgraph sharedFront [Shared front]
    UIC[web-api-client]
    UI[ui]
  end

  subgraph engines [Engines - ports only]
    SE[slice-engine]
    REP[reporting]
  end

  subgraph adapters [Adapters]
    MEM[memory]
    MON[mongo]
    BR[browser + fixtures]
  end

  DOM[domain]

  WA --> UIC
  WS --> UIC
  EXT --> UIC
  WA --> UI
  WS --> UI
  UIC --> API
  API --> SE
  API --> REP
  API --> MEM
  API --> MON
  API --> BR
  SE --> DOM
  REP --> DOM
  SE --> BR
  MEM --> DOM
  MON --> DOM
  BR --> DOM
```

Слои снизу вверх:

1. **`domain`** — типы, port-интерфейсы (`CatalogStore`, `SliceStore`, …), чистые хелперы. **Без I/O.**
2. **Адаптеры** — `memory` (Maps для тестов/демо), `mongo` (RW + RO-обёртки), `browser` (парсеры + fixture `PageSource`).
3. **Движки** — `slice-engine` (срезы, ingest, коррекции, jobs), `reporting` (materialize sales, aggregates, Excel). Зависят от domain (+ browser у slice-engine), **не** от mongo/memory.
4. **`apps/api`** — единственный HTTP-процесс и **composition root**: собирает deps, вешает роуты.
5. **Фронты и extension** — не импортируют domain/mongo/engines. Только `@balloons/web-api-client` (Zod DTO + typed fetch) и `@balloons/ui`.

Порядок сборки в корневом `package.json` отражает эту пирамиду: domain → adapters → engines → client/ui → apps.

### Зачем ports/adapters

- В unit/CI движки и роуты гоняются на `@balloons/memory` без Mongo.
- Один и тот же `slice-engine` / `reporting` обслуживает local RW и live RO — различаются только объекты в `createAppDeps()`.
- Случайная запись в live блокируется RO-адаптерами (`AnalyticsWriteBannedError`), а не «договорённостью в голове».

Точка сборки: [`apps/api/src/composition.ts`](../apps/api/src/composition.ts), форма deps — [`apps/api/src/deps.ts`](../apps/api/src/deps.ts).

---

## 4. Два мира данных

```mermaid
flowchart LR
  WH[btw-wh-server] -->|writes| Atlas[(Live Atlas)]
  Atlas -->|RO only| Ana[balloons analytics stores]
  SE[slice-engine / ops] -->|RW| Local[(Local Mongo sandbox)]
  Ana -.->|никогда write до cutover Go| Atlas
```

| Мир           | Env                   | Кто использует в API                                        | Режим        |
| ------------- | --------------------- | ----------------------------------------------------------- | ------------ |
| Analytics     | `ANALYTICS_MONGO_URI` | reports, excel, GET catalog filters, WH login               | Mongo **RO** |
| Ops / slices  | `SLICES_MONGO_URI`    | catalog mutations, points, jobs, corrections, materialize   | Mongo **RW** |
| Default/tests | оба unset             | всё на `@balloons/memory` (analytics = те же refs, что ops) | in-process   |

В коде это два набора портов в `AppDeps`:

- **Ops:** `deps.catalog` / `deps.slices` / `deps.sales`
- **Analytics:** `deps.analytics.catalog` / `.slices` / `.sales`

Пример разделения на роутах: GET catalog → analytics; seed/update/delete catalog → ops. Reports/Excel → только analytics. Slice jobs и upsert точек → только ops.

Правила write-ban и карта портов — [CUTOVER.md](./CUTOVER.md), [modules/mongo.md](./modules/mongo.md).

---

## 5. Три потока end-to-end

### 5.1. Analytics: прочитать отчёт

Типичный продуктовый день. Данные уже лежат в live (их написал WH).

```mermaid
sequenceDiagram
  participant UI as web-analytics
  participant C as web-api-client
  participant API as apps/api
  participant R as reporting
  participant S as analytics stores RO

  UI->>C: GET reports / excel-jobs
  C->>API: HTTP + JWT
  API->>R: aggregate / excel builder
  R->>S: list points / sales / catalog
  S-->>UI: JSON / xlsx
```

UI: `apps/web-analytics` (порт 5174) → страницы sales/stock/statistics/comparison/excel.  
API: `routes/reports.ts`, `routes/excelJobs.ts`.  
Движок: `@balloons/reporting`.

### 5.2. Ops: прогнать slice job в sandbox

Локальная отладка pipeline. Пишет **только** в local/memory, затем materialize sales на ops-stores.

```mermaid
sequenceDiagram
  participant UI as web-slices
  participant API as apps/api
  participant Q as sliceJobs queue
  participant E as slice-engine
  participant B as browser fixtures
  participant Ops as ops SliceStore
  participant R as reporting materialize

  UI->>API: POST /slice-jobs slice.run
  API->>Q: enqueue
  Q->>E: runSliceForKonk
  E->>B: getSkuPageHtml / parse
  E->>Ops: upsertPoint
  Ops->>R: OnSliceStockMutated
  R->>Ops: replaceDay sales rollup
```

`PageSource` в API всегда fixture-based (`fixtures/pages/<konk>/`) — live fetch в процессе API/CI нет.  
После записи стока срабатывает хук materialize (пересчёт продаж за день и соседний день).

### 5.3. Extension: захватить HTML с вкладки

Расширение **не парсит** разметку. Оно снимает `outerHTML` и отдаёт API; парсинг — в `@balloons/browser` / ingest в `slice-engine`.

```text
web-slices Capture → bridge JWT → extension service worker
  → tab outerHTML
  → POST /slices/:konk/ingest (или skugr fill ingest)
  → parse → upsert только если точка missing/invalid
```

---

## 6. Карта apps и packages

Кратко: роль и куда зайти глазами. Без дерева файлов.

### Apps

| Путь                 | Роль                                                           | Entry                                        |
| -------------------- | -------------------------------------------------------------- | -------------------------------------------- |
| `apps/api`           | Единственный Express API; composition dual DB; auth; все роуты | `src/index.ts` → `composition.ts` → `app.ts` |
| `apps/web-analytics` | Продуктовый UI отчётов (live RO)                               | `src/main.tsx`, `src/api/client.ts`          |
| `apps/web-slices`    | Ops sandbox: catalog, jobs, corrections, ingest                | `src/main.tsx`, `features/ingest/*`          |
| `apps/extension`     | Chrome MV3: capture HTML → ingest                              | `src/background.ts`, `capture/*`             |

Порты dev: API `3000`, web-slices `5173`, web-analytics `5174`.

### Packages

| Пакет                      | Роль                                                             | Entry                                  |
| -------------------------- | ---------------------------------------------------------------- | -------------------------------------- |
| `@balloons/domain`         | Типы, порты, `-1`, sliceDate, profiles, fixture Zod              | `packages/domain/src/index.ts`         |
| `@balloons/memory`         | In-memory adapters + `createSeededWorld`                         | `packages/memory/src/index.ts`         |
| `@balloons/mongo`          | Mongo RW/RO adapters, collections, write-ban                     | `packages/mongo/src/index.ts`          |
| `@balloons/browser`        | Парсеры, fixture PageSource, multi-stage pipelines               | `packages/browser/src/index.ts`        |
| `@balloons/slice-engine`   | Orch срезов, compensation, ingest, skugr-fill, corrections, jobs | `packages/slice-engine/src/index.ts`   |
| `@balloons/reporting`      | Sales math, materialize, JSON reports, Excel jobs                | `packages/reporting/src/index.ts`      |
| `@balloons/web-api-client` | Общий typed HTTP + Zod DTO для API и фронтов                     | `packages/web-api-client/src/index.ts` |
| `@balloons/ui`             | Shared HeroUI kit, shell, charts                                 | `packages/ui/src/index.ts`             |

### Fixtures

`fixtures/pages/<konk>/` — pack’и HTML/JSON + `manifest.json` на конкурента (`_sample`, `air`, `balun`, …).  
Контракт — [modules/fixtures.md](./modules/fixtures.md).

---

## 7. Архитектурные решения: решение → зачем

| Решение                        | Зачем                                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------------- |
| Peer-konk only                 | Держать продукт CI отдельно от склада; не смешивать baseline с btrade/sharik            |
| Dual Mongo + write-ban         | Читать live truth в analytics и безопасно крутить ops sandbox без риска испортить Atlas |
| WH isolation                   | Не менять `btw-wh-server` «ради balloons», пока нет cutover Go                          |
| Ports / adapters               | Тестируемость, смена persistence без правок движков                                     |
| Один API, два фронта           | Общие auth/jobs/reports; разный UX ops vs analytics без двух бэкендов                   |
| Fixtures-first scraping        | Детерминированный CI; парсеры не зависят от живых сайтов                                |
| Notifier port                  | Telegram только в prod adapter; в тестах no-op / spy                                    |
| Shared `ui` + `web-api-client` | Один контракт DTO и один визуальный язык на оба Vite-приложения                         |
| ROADMAP закрыт                 | Не тащить работу по старому фазовому чеклисту; Phase 12 только по Go                    |

---

## 8. Практический навигатор

| Хочу…                            | Куда идти                                                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Новый / править JSON-отчёт       | `packages/reporting` → `routes/reports.ts` → страница в `web-analytics`; docs: [modules/reporting.md](./modules/reporting.md), [api/reports.md](./api/reports.md)        |
| Excel-выгрузку                   | `packages/reporting` excel kinds + `excelJobs`; UI `/excel`; [api/excel-jobs.md](./api/excel-jobs.md)                                                                    |
| Парсер / разметку konk           | `packages/browser` + pack в `fixtures/pages/<konk>/`; golden/CI без live fetch; [modules/browser.md](./modules/browser.md), [modules/fixtures.md](./modules/fixtures.md) |
| Slice / compensation job         | `packages/slice-engine` + `routes/sliceJobs.ts`; UI `web-slices` `/jobs`; [modules/slice-engine.md](./modules/slice-engine.md)                                           |
| Client ingest / extension        | ingest в slice-engine; `apps/extension`; bridge в `web-slices` features/ingest; [frontend/extension.md](./frontend/extension.md)                                         |
| Коррекцию pack-flip / band-spike | slice-engine corrections + `routes/corrections.ts`; [api/corrections.md](./api/corrections.md)                                                                           |
| Тип / порт / семантику `-1`      | `packages/domain`; [modules/domain.md](./modules/domain.md)                                                                                                              |
| Подключить другую БД / RO vs RW  | `apps/api/src/composition.ts`, `packages/mongo`; [CUTOVER.md](./CUTOVER.md)                                                                                              |
| Тест на новое поведение          | Vitest рядом с модулем в том же PR; HTML только из fixtures; Telegram — mock; см. `.cursor/rules/tests.mdc`                                                              |

### Читать дальше

| Doc                                                                               | О чём                                              |
| --------------------------------------------------------------------------------- | -------------------------------------------------- |
| [CUTOVER.md](./CUTOVER.md)                                                        | Dual DB, write-ban, adapter map, deferred Phase 12 |
| [modules/domain.md](./modules/domain.md)                                          | Типы, порты, sliceDate, `-1`                       |
| [modules/memory.md](./modules/memory.md)                                          | In-memory + seed                                   |
| [modules/mongo.md](./modules/mongo.md)                                            | Коллекции, RO/RW, indexes                          |
| [modules/browser.md](./modules/browser.md) / [fixtures.md](./modules/fixtures.md) | Парсеры и packs                                    |
| [modules/slice-engine.md](./modules/slice-engine.md)                              | Jobs, ingest, corrections                          |
| [modules/reporting.md](./modules/reporting.md)                                    | Materialize, aggregates, Excel                     |
| [modules/notify.md](./modules/notify.md)                                          | Notifier / Telegram                                |
| [api/README.md](./api/README.md)                                                  | Индекс HTTP                                        |
| [frontend/README.md](./frontend/README.md)                                        | Два фронта + extension                             |
| [ROADMAP.md](./ROADMAP.md)                                                        | Архив фаз (не план работ)                          |
