# Catalog

Dual persistence (see [CUTOVER](../CUTOVER.md)):

- **GET** list/detail → `deps.analytics.catalog` (live RO when `ANALYTICS_MONGO_URI` is set; otherwise shared memory/ops)
- **POST/PUT/DELETE** + stock-band discover/batch-correct → `deps.catalog` (ops sandbox RW)

Every entity supports seed (`POST`) plus update/delete (`PUT`/`DELETE`). Stock-bands also expose discover / batch-correct.

## List pagination

`GET /catalog/konks|prods|skus|skugrs` are **paged** (same shape as WH):

| Query                   | Notes                                                |
| ----------------------- | ---------------------------------------------------- |
| `page`                  | 1-based, default `1`                                 |
| `limit`                 | default `20`, max `100`                              |
| `search`                | case-insensitive; title (sku also productId/artikul) |
| `konkName` / `prodName` | exact filters on skus & skugrs                       |
| `isInvalid`             | sku only (`"true"` / `"false"`)                      |
| `isSliced`              | skugr only                                           |

Response:

```json
{
  "items": [/* entities sorted by title */],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```

Dialogs use infinite scroll (`page++` while `hasNext`). Entity pages use Prev/Next + search/filters.

## Routes

| Method   | Path                                 | Notes                                             |
| -------- | ------------------------------------ | ------------------------------------------------- |
| `GET`    | `/catalog/konks`                     | `{ items, pagination }` + `page`/`limit`/`search` |
| `GET`    | `/catalog/konks/:name`               |                                                   |
| `POST`   | `/catalog/konks`                     | seed                                              |
| `PUT`    | `/catalog/konks/:name`               | body.name must match path; name immutable         |
| `DELETE` | `/catalog/konks/:name`               | `{ ok: true }`                                    |
| `GET`    | `/catalog/prods`                     | `{ items, pagination }`                           |
| `GET`    | `/catalog/prods/:name`               |                                                   |
| `POST`   | `/catalog/prods`                     | seed                                              |
| `PUT`    | `/catalog/prods/:name`               | body.name must match path                         |
| `DELETE` | `/catalog/prods/:name`               | `{ ok: true }`                                    |
| `GET`    | `/catalog/skus`                      | + `konkName`, `prodName`, `isInvalid`             |
| `GET`    | `/catalog/skus/:id`                  |                                                   |
| `POST`   | `/catalog/skus`                      | seed                                              |
| `PUT`    | `/catalog/skus/:id`                  | body.id must match path                           |
| `DELETE` | `/catalog/skus/:id`                  | `{ ok: true }`                                    |
| `GET`    | `/catalog/skugrs`                    | + `konkName`, `prodName`, `isSliced`              |
| `GET`    | `/catalog/skugrs/:id`                |                                                   |
| `POST`   | `/catalog/skugrs`                    | seed                                              |
| `PUT`    | `/catalog/skugrs/:id`                | body.id must match path                           |
| `DELETE` | `/catalog/skugrs/:id`                | `{ ok: true }`                                    |
| `GET`    | `/catalog/stock-bands`               | query: `konkName` (unpaged for now)               |
| `POST`   | `/catalog/stock-bands`               | seed                                              |
| `GET`    | `/catalog/stock-bands/:id`           |                                                   |
| `PUT`    | `/catalog/stock-bands/:id`           | full band body                                    |
| `DELETE` | `/catalog/stock-bands/:id`           | `{ ok: true }`                                    |
| `POST`   | `/catalog/stock-bands/discover`      | sync discover; range cap **93d**                  |
| `POST`   | `/catalog/stock-bands/batch-correct` | enqueues job; range cap **366d**                  |

All routes require JWT. Zod DTOs: `@balloons/web-api-client`.

GET list/detail responses set `Cache-Control: private, max-age=60`.

Range caps: `400` with `error: range_cap_exceeded` (+ `details.kind` / `maxDays` / `actualDays`) or `invalid_date_range`.
