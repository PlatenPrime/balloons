# Frontend

Два Vite+React приложения и Chrome extension поверх одного `apps/api`.  
Фазы UI после MVP: **Phase 6** design system → **8** analytics UX → **9** ops UX — см. [ROADMAP](../ROADMAP.md).  
Persistence: analytics → live Mongo RO (Phase 7); slices → local Mongo; writer cutover — Phase 12 ([CUTOVER](../CUTOVER.md)).

| App       | Путь                 | Роль                                             | Phase               |
| --------- | -------------------- | ------------------------------------------------ | ------------------- |
| Ops       | `apps/web-slices`    | Срезы, коррекции, catalog CRUD, client-ingest UI | 5.1–5.2, **9**      |
| Analytics | `apps/web-analytics` | Charts, statistics, comparison, CI excel         | 5.3, **8**          |
| Extension | `apps/extension`     | MV3 HTML capture → ingest API                    | 5.4, polish in 9/11 |
| UI kit    | `packages/ui`        | HeroUI + tokens + shells (оба фронта)            | **6**               |

## Стек

- Vite + React + TypeScript
- TanStack Query, React Router, Zod, react-hook-form
- Tailwind + shared HeroUI via [`packages/ui`](./design-system.md) (`@balloons/ui`)
- Общий клиент: `packages/web-api-client` (typed fetch + Zod DTO)

Ориентир UX — CI-часть `btw-wh/web` (пересборка, не копипаст; без склада / grabo / btrade baseline).  
Performance principles — ROADMAP §2.7.

## Локальный запуск

```bash
npm run dev                          # api + web-slices + web-analytics
# or separately:
npm run dev:api
npm run dev:web-slices
npm run dev:web-analytics
npm run build -w @balloons/extension   # or npm run dev:extension
```

| Process       | Port   | Status                                        |
| ------------- | ------ | --------------------------------------------- |
| api           | `3000` | live (`dev:api`)                              |
| web-slices    | `5173` | live (`dev:web-slices`, Phase 5.2 ops)        |
| web-analytics | `5174` | live (`dev:web-analytics`, Phase 5.3 reports) |
| extension     | —      | load unpacked `apps/extension/dist` (5.4)     |

Env scaffold: `apps/web-slices/.env.example` / `apps/web-analytics/.env.example` → `VITE_API_URL=http://localhost:3000`.  
CORS на api разрешает оба frontend origin (`WEB_SLICES_ORIGIN` / `WEB_ANALYTICS_ORIGIN`).

## Документы

- [design-system.md](./design-system.md) — Phase 6 `@balloons/ui` (glass, theme, AppShell)
- [web-slices.md](./web-slices.md) — маршруты и ops flows
- [web-analytics.md](./web-analytics.md) — маршруты и reports
- [extension.md](./extension.md) — MV3 + bridge
- [../api/README.md](../api/README.md) — группы HTTP-роутов
- [../CUTOVER.md](../CUTOVER.md) — dual DB + writer ban
