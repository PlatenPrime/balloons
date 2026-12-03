# web-slices (ops)

Приложение: `apps/web-slices`.  
Phases: **5.1** scaffold → **5.2** ops → **9** product UX (закрыта).  
Общий клиент: `packages/web-api-client`. API: [../api/README.md](../api/README.md).

## Цель

Операторский продукт на local Mongo: catalog CRUD, day monitor, jobs, corrections (hasRun + range caps), client-ingest. Analytics только читает справочники.

## Локальный запуск

```bash
npm run dev:api
npm run dev:web-slices
npm run build -w @balloons/extension   # optional: Capture via MV3
```

| Process    | Port / env                                                                        |
| ---------- | --------------------------------------------------------------------------------- |
| api        | `3000`                                                                            |
| web-slices | `5173` (`VITE_API_URL`, `VITE_ANALYTICS_APP_URL` default `http://localhost:5174`) |
| extension  | load unpacked `apps/extension/dist` (see [extension.md](./extension.md))          |

Login: with API `ANALYTICS_MONGO_URI` (and no `AUTH_USERS`) — WH `users` + bcrypt. Else demo `admin` / `admin`. JWT в `localStorage` (`balloons.web-slices.token` + `balloons.web-slices.role`).  
Roles: `viewer` (read-only; Corrections скрыты в sidebar), `editor` / `admin` (write CTAs).  
Seeded demo konk: `air`. Default day на `/slices`: `2026-07-15T00:00:00.000Z`.

## Маршруты

| Path               | Назначение                                                                         |
| ------------------ | ---------------------------------------------------------------------------------- |
| `/login`           | Auth (JWT)                                                                         |
| `/health`          | Status card: API reachable, signed-in user, base URL. Footer link, not a nav group |
| `/konks`           | List + create                                                                      |
| `/konks/:name`     | Edit/delete + **client-ingest** (Capture / paste)                                  |
| `/prods`           | Manufacturers list + create                                                        |
| `/prods/:name`     | Edit/delete                                                                        |
| `/skugrs`          | List + create; filters `konkName`, `isSliced` (entity select)                      |
| `/skugrs/:id`      | Edit/delete; clickable skuIds                                                      |
| `/skus`            | List + create; filters `konkName`, `isInvalid`                                     |
| `/skus/:id`        | Edit/delete; links to day slices / ingest                                          |
| `/slices`          | Day monitor: meta, invalid table, Run slice / Compensation, putPoint, deep-links   |
| `/jobs`            | sliceJobs list + poll/cancel; URL filters `kind` / `konk`; link back to day        |
| `/pack-flips`      | URL filters + **hasRun** Preview → Apply; caps 93d / 366d                          |
| `/band-spike`      | URL filters + Discover → correct; caps 93d / 31d                                   |
| `/stock-bands`     | List + create                                                                      |
| `/stock-bands/:id` | Update/delete + Discover table + batch-correct; caps 93d / 366d                    |
| `/`                | Redirect → `/konks`                                                                |

Исключить: warehouse, btrade/sharik baseline, grabo.

## Flows

1. **Day run:** `/slices?konk=air&day=…` → Run slice → poll banner → day-meta / invalid points.
2. **Compensation / post-corrections:** Compensation = job `compensation.run`; post-correction = `putPoint` on slices (отдельного job kind нет).
3. **Discover → correct:** pack-flips / band-spike / stock-band — filters in URL; expensive discover only after explicit CTA (`hasRun`); Apply/Correct after preview.
4. **Deep-link:** invalid row → Pack-flip / Band-spike with `konk` + `productIds` + day range prefilled.
5. **Cross-app:** Day monitor → analytics `/sales` or `/stock` via `VITE_ANALYTICS_APP_URL` (wire `day` → `dateFrom`/`dateTo` YYYY-MM-DD).
6. **Client-ingest:** `/konks/:name` pending → **Capture** (MV3) or paste HTML → ingest → refresh pending.

## Range caps

Client + server (`assertRangeCap` / `validateRangeCap`):

| Kind         | Max days | Used on                                       |
| ------------ | -------- | --------------------------------------------- |
| discover     | 93       | pack-flips preview, band-spike/stock discover |
| post-correct | 31       | band-spike correct                            |
| patch        | 366      | pack-flips apply, stock-band batch-correct    |

## UI-паттерн

Fetcher (TanStack Query) → page container → view; filters in URL (draft → Apply where needed); jobs via `useSliceJobPoll`.  
UI: shared [`@balloons/ui`](./design-system.md). Large lists (invalid/all points, discover, skus/skugrs) use `VirtualizedTable`. One primary CTA per action group.  
Nav — app-local thin wrapper (`balloons / slices`). Ops pages via `React.lazy`.

## DoD

- **5.1 / 5.2:** закрыты.
- **9:** полный ops-день на local Mongo как продукт (CRUD catalog + Prods, day/jobs, hasRun+caps, ingest polish, docs).
