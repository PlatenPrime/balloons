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
- **Auth:** JWT HS256; roles `admin`/`editor`/`viewer` (`AUTH_USERS` JSON or single-user fallback). Mutating methods need `editor+`; `browser-debug` needs `admin`.
- **Persist:** default `@balloons/memory` + fixture `PageSource`. Dual Mongo via env:
  - `ANALYTICS_MONGO_URI` → RO stores for **reports / excel** (`deps.analytics`)
  - `SLICES_MONGO_URI` → RW stores for **catalog / slices / jobs / materialize**
  - Live writes banned on analytics adapters until an explicit cutover Go — [CUTOVER](../CUTOVER.md), [mongo.md](../modules/mongo.md)
- **Client:** `packages/web-api-client` — Zod DTO + `createWebApiClient`.

## Dev

```bash
npm run dev:api
```

Defaults: port `3000`, user `admin` / `admin`. Env template: `apps/api/.env.example`.
