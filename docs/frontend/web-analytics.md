# web-analytics (reports)

Приложение: `apps/web-analytics`.  
База: product UX Phase **8** на live RO / memory API; дальше развивается **вне** закрытого фазового roadmap.  
Общий клиент: `packages/web-api-client`. UI: [`@balloons/ui`](./design-system.md). API: [../api/README.md](../api/README.md).

## Цель

Отчёты и Excel на сырье срезов (live RO через `ANALYTICS_MONGO_URI`). Product UX (не debug): date toolbar, metrics, statistics drill, comparison tabs + session restore, multi-SKU select, kind-specific excel forms. Peer-konk only — без btrade/grabo/sharik baseline.

## Локальный запуск

```bash
npm run dev:api
npm run dev:web-analytics
```

|           |                                                                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Port      | `5174` (`strictPort`)                                                                                                                          |
| Env       | `VITE_API_URL`, `VITE_SLICES_APP_URL` (default `http://localhost:5173`) — см. `.env.example`                                                   |
| Login     | With API `ANALYTICS_MONGO_URI` (and no `AUTH_USERS`) — WH `users` + bcrypt. Else demo `admin` / `admin`. Role в `balloons.web-analytics.role`. |
| Token key | `balloons.web-analytics.token` (отдельный от web-slices)                                                                                       |
| Roles     | `viewer` — reports only (Excel nav скрыт); `editor`/`admin` — create/cancel excel jobs                                                         |

Live analytics: API `ANALYTICS_MONGO_URI` (Phase 7 RO). Без URI — memory seed (`air` / `sample-prod`, demo points 2026-07-14…16).

## Маршруты

| Path                | Назначение                          | API                                            |
| ------------------- | ----------------------------------- | ---------------------------------------------- |
| `/login`            | Auth                                | `POST /auth/login`                             |
| `/sales`            | Sales time series + metrics         | `GET /reports/sales-series`                    |
| `/stock`            | Stock time series + metrics         | `GET /reports/stock-series`                    |
| `/statistics`       | Manufacturer pie                    | `GET /reports/manufacturers-pie`               |
| `/statistics/prod`  | Drill → skugr groups                | `GET /reports/konk-prod-groups`                |
| `/statistics/skugr` | Drill → daily + SKU table           | `GET /reports/skugr-daily`, `skugr-skus-sales` |
| `/sku`              | SKU by date                         | `GET /reports/sku-by-date`                     |
| `/sku/range`        | SKU range                           | `GET /reports/sku-range`                       |
| `/comparison`       | Tabs → konks / skus                 | —                                              |
| `/comparison/konks` | Peer konk pie                       | `GET /reports/prod-konks-pie`                  |
| `/comparison/skus`  | Multi-SKU selection pie             | `GET /reports/selection-pie`                   |
| `/excel`            | Kind forms + job list/poll/download | `/excel-jobs*`                                 |

Default URL filters: dates = last 7 days (`7d` preset, local today). Konk / prod / SKU are empty until the operator picks them (no `air` / `sample-prod` / first-SKU auto-fill). Excel Create is gated until required picks are set; selection `selectAll` with no filters warns that the job covers all SKUs in range.

Comparison session: `sessionStorage` key `balloons.web-analytics.comparison` (dates/prod/tab-specific); URL остаётся source of truth после Apply.

## Flows

1. **Charts:** draft filters → Apply → URL → TanStack Query (`staleTime` reports 30s / catalog 5m) → `SeriesChart` / `PieChartCard` + `MetricStrip`.
2. **Statistics drill:** overview → prod (prefetch on hover) → skugr → optional `/sku` / `/sku/range`.
3. **Comparison:** tabs Konks | SKUs; searchable catalog dialogs (infinite scroll) вместо dump-all MultiSelect; session restore при пустом URL.
4. **Excel:** kind select + kind-specific form → create → poll → download / cancel. JSON textarea нет.
5. **Cross-app:** Sales/Stock → ops `/slices?konk&day` via `VITE_SLICES_APP_URL` (`dateTo` → wire day).

Catalog pickers: **Konk/Prod** stay as `EntitySelect` (title + image). **Skugr/SKU** use `CatalogEntityDialog` (search + infinite `page`). Skugr list is scoped by selected konk; when prod is set — by `prodName` too; changing konk/prod clears skugr. Skugr thumbnails use manufacturer `imageUrl`.

## UI-паттерн

Vite + React + TS + TanStack Query + Router + Tailwind v4.  
Chrome: `PageHeader` (crumbs into the shell bar), `FilterBar`, HeroUI date range, presets 7d / 30d / MTD, `QueryState`.  
Nav groups in `AppShell`: Reports, Compare, Export. Sales is a line chart; stock is an area chart. Excel kinds are cards. Lazy routes; Suspense → `Skeleton`.

## Тесты

Vitest node (без RTL для pages): helpers в `src/lib/`:

- auth: `session`, `guard`, `loginRedirect`
- filters: `urlSearch`, `datePresets`, `comparisonSession`
- reports: `reportSeries`, `reportPies`, `prefetchReports`
- excel: `excelJobStatus`, `excelParams`

## DoD

- Оператор: sales → statistics drill → comparison → excel без debug-UI.
- btrade/grabo отсутствуют в UI и baseline.
- CI: `format:check` + `lint` + `build` + `typecheck` + `test:run`.
