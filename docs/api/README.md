# API

Приложение: `apps/api` (один Express-процесс: срезы + отчёты + jobs).  
Phase **5.0** — HTTP surface на memory/engine/reporting. Typed client: `@balloons/web-api-client`.

Фронты: [../frontend/README.md](../frontend/README.md). Steady state + write-ban: [../CUTOVER.md](../CUTOVER.md). Фазовый roadmap — [архив](../ROADMAP.md).

## Уже есть

| Method | Path      | Auth | Notes          |
| ------ | --------- | ---- | -------------- |
| `GET`  | `/health` | no   | `{ ok: true }` |

Детали по группам:

- [auth.md](./auth.md)
- [catalog.md](./catalog.md)
- [slices.md](./slices.md)
- [skugr-fill.md](./skugr-fill.md)
- [slice-jobs.md](./slice-jobs.md)
- [corrections.md](./corrections.md)
- [reports.md](./reports.md)
- [excel-jobs.md](./excel-jobs.md)
- [browser-debug.md](./browser-debug.md)

## Cross-cutting

- **CORS:** `http://localhost:5173` (web-slices), `http://localhost:5174` (web-analytics); override via `WEB_SLICES_ORIGIN` / `WEB_ANALYTICS_ORIGIN`.
- **Auth:** JWT HS256; roles `admin`/`editor`/`viewer`. Backend: `AUTH_USERS` → else WH `users` bcrypt via `ANALYTICS_MONGO_URI` → else `AUTH_USERNAME`/`PASSWORD`. See [auth.md](./auth.md). Mutating methods need `editor+`; `browser-debug` needs `admin`.
- **Persist:** default `@balloons/memory` + fixture `PageSource`. Dual Mongo via env:
  - `ANALYTICS_MONGO_URI` → RO stores for **reports / excel / GET catalog filters / WH login** (`deps.analytics`)
  - `SLICES_MONGO_URI` → RW stores for **catalog mutations / slices / jobs / materialize** (`deps.catalog`)
  - Live writes banned on analytics adapters until an explicit cutover Go — [CUTOVER](../CUTOVER.md), [mongo.md](../modules/mongo.md)
- **Client:** `packages/web-api-client` — Zod DTO + `createWebApiClient`.

## Dev

```bash
npm run dev:api
```

Defaults: port `3000`, user `admin` / `admin`. Env template: `apps/api/.env.example`.

Copy to **`apps/api/.env`** (gitignored). On boot `index` loads that file via `process.loadEnvFile` (path relative to the package, not cwd). Without `ANALYTICS_MONGO_URI` reports and catalog GETs stay on memory seed; with it — live RO Mongo (including peer `konks` for filters). Startup log shows `persist: analytics=mongo-ro|memory`.
