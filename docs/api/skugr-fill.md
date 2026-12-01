# Skugr fill (client channel)

Populate a skugr’s `skuIds` from a competitor group listing page (extension capture or pasted HTML). Separate from SKU client-ingest.

| Method | Path                         | Auth   | Notes                                             |
| ------ | ---------------------------- | ------ | ------------------------------------------------- |
| `GET`  | `/skugrs/:konk/fill/pending` | JWT    | Skugrs with URL and empty `skuIds`                |
| `POST` | `/skugrs/:konk/fill/ingest`  | editor | `{ skugrId, html, sourceUrl }` → fill/create SKUs |

Requires `editor+`. Grabо never.
