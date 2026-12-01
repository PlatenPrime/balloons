# Slice jobs

Lease-backed queue (`createSliceJobQueue` + `JobLeaseStore`). With `SLICES_MONGO_URI` jobs persist in `slice_jobs` for multi-instance claim/reclaim. Kinds: `slice.run`, `compensation.run`, `stock-band.batch-correct`.

Optional Telegram notify on terminal status — [notify.md](../modules/notify.md).

## Routes

| Method | Path                     | Notes                                    |
| ------ | ------------------------ | ---------------------------------------- |
| `POST` | `/slice-jobs`            | 202 + job; body discriminated by `kind`  |
| `GET`  | `/slice-jobs`            | `{ items }`                              |
| `GET`  | `/slice-jobs/:id`        | poll                                     |
| `POST` | `/slice-jobs/:id/cancel` | cancel queued/running; no-op if terminal |
