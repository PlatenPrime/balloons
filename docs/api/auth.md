# Auth

JWT (HS256). Shared credentials for web-slices, web-analytics, and extension.

## Backends

Resolve order at API boot:

1. **`AUTH_USERS`** — plaintext JSON override (CI / local sandbox)
2. else **`ANALYTICS_MONGO_URI`** — read-only WH `users` (+ optional `roles`) with **bcrypt** password verify (same hashes as `btw-wh-server`). If that URI is set and the analytics connection is missing, boot **throws** instead of falling back to `admin` / `admin`.
3. else **`AUTH_USERNAME` / `AUTH_PASSWORD`** — single user, role `admin` (default `admin` / `admin`)

Live login does **not** write users, register, or accept WH JWTs — balloons issues its own token after bcrypt check.

### WH role → balloons

| WH (`users.role` / `roles.value`) | balloons |
| --------------------------------- | -------- |
| `USER`                            | `viewer` |
| `EDITOR`                          | `editor` |
| `ADMIN` / `PRIME`                 | `admin`  |

Empty role defaults to `USER`. Unknown role → login rejected (`invalid_credentials`).

Roles: `admin` > `editor` > `viewer`.

| Role     | Access                                                               |
| -------- | -------------------------------------------------------------------- |
| `viewer` | GET only (catalog / slices / reports / job status)                   |
| `editor` | + catalog CRUD, corrections, jobs create/cancel, ingest, meta writes |
| `admin`  | + `browser-debug`                                                    |

Mutating methods without `editor+` → `403 forbidden`. `browser-debug` requires `admin`.

## Routes

| Method | Path          | Auth | Body / notes                                 |
| ------ | ------------- | ---- | -------------------------------------------- |
| `POST` | `/auth/login` | no   | `{ username, password }` → `{ token, user }` |
| `GET`  | `/auth/me`    | JWT  | same user object                             |

`user`: `{ username, role, displayName, avatarUrl }`. `displayName` is WH `fullname` (or username). `avatarUrl` is `photo` when it is an `http(s)` URL, otherwise `null`. Both claims ride in the balloons JWT. Header shows the name and avatar (initials if there is no photo).

All other API routes (catalog, reports, slices, jobs, …) require `Authorization: Bearer <token>` → otherwise `401 unauthorized`.

## Config (process env)

- `JWT_SECRET` (default `balloons-dev-secret`)
- `AUTH_USERS` — JSON array `[{ "username", "password", "role" }]` (plaintext override; preferred for CI)
- `AUTH_USERNAME` / `AUTH_PASSWORD` — single-user fallback when no `AUTH_USERS` and no analytics Mongo
- `ANALYTICS_MONGO_URI` — enables WH `users` bcrypt login (and live analytics reads)

Bearer header: `Authorization: Bearer <token>`.
