# Auth

JWT (HS256) over in-memory users. Shared credentials for web-slices, web-analytics, and extension.

Roles: `admin` > `editor` > `viewer`.

| Role     | Access                                                               |
| -------- | -------------------------------------------------------------------- |
| `viewer` | GET only (catalog / slices / reports / job status)                   |
| `editor` | + catalog CRUD, corrections, jobs create/cancel, ingest, meta writes |
| `admin`  | + `browser-debug`                                                    |

Mutating methods without `editor+` → `403 forbidden`. `browser-debug` requires `admin`.

## Routes

| Method | Path          | Auth | Body / notes                                                     |
| ------ | ------------- | ---- | ---------------------------------------------------------------- |
| `POST` | `/auth/login` | no   | `{ username, password }` → `{ token, user: { username, role } }` |
| `GET`  | `/auth/me`    | JWT  | `{ username, role }`                                             |

## Config (process env)

- `JWT_SECRET` (default `balloons-dev-secret`)
- `AUTH_USERS` — JSON array `[{ "username", "password", "role" }]` (preferred)
- `AUTH_USERNAME` / `AUTH_PASSWORD` — single-user fallback (role `admin`, default `admin` / `admin`)

Bearer header: `Authorization: Bearer <token>`.
