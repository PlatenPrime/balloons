# balloons

Competitive intelligence product: competitor stock/price **slices**, reports, and ops/analytics UIs.

This is **not** the warehouse. Inventory and warehouse APIs stay in `btw-wh-server`.

**Current focus:** analytics (API + `web-analytics`) on **live read-only** Mongo. Prod slices stay on `btw-wh-server`. Balloons slice ops use **local** Mongo sandbox only. Writer cutover is **deferred** (no live writes from balloons until an explicit Go) — see [docs/CUTOVER.md](docs/CUTOVER.md).

Phases 0–11 are done; the phase [docs/ROADMAP.md](docs/ROADMAP.md) is a **closed archive**. Further work is ad-hoc or via future roadmaps.

**How the repo fits together** (layers, dual DB, data flows): [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Requirements

- Node.js `>=26`
- npm (workspaces)

## Setup

```bash
npm install
```

## Scripts

| Script             | Purpose                                      |
| ------------------ | -------------------------------------------- |
| `npm run ci`       | format:check + lint + test:run + build       |
| `npm run dev:api`  | API with reload (`GET /health` on port 3000) |
| `npm run build`    | Build workspace packages that define `build` |
| `npm run test:run` | Vitest once                                  |

## Local API

```bash
npm run dev:api
```

Then: `GET http://localhost:3000/health` → `200` `{ "ok": true }`.

Override port with `PORT`.

## Layout (high level)

```
apps/api            Express API (composition root: dual Mongo / memory)
apps/web-analytics  Reports UI (live RO Mongo)
apps/web-slices     Ops sandbox UI (local slices Mongo)
apps/extension      Chrome MV3 HTML capture → ingest
packages/domain     types, ports, sliceDate, -1, fixture schema
packages/memory     InMemory* stores + seed factories
packages/mongo      Mongo RW + RO adapters, write-ban
packages/browser    parsers + fixture PageSource
packages/slice-engine  slice/compensation/ingest/corrections/jobs
packages/reporting  materialize, aggregates, Excel jobs
packages/web-api-client  Zod DTO + typed HTTP client
packages/ui         shared HeroUI kit for both Vite apps
fixtures/pages      HTML fixture packs per competitor
docs/               ARCHITECTURE + CUTOVER + module/api/frontend docs
```

Narrative guide: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
