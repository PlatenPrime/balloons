# Corrections

Pack-flips and band-spike helpers from `@balloons/slice-engine`. Stock-band discover/batch also under [catalog](./catalog.md).

## Routes

| Method | Path                               | Notes                                                      |
| ------ | ---------------------------------- | ---------------------------------------------------------- |
| `POST` | `/corrections/pack-flips/preview`  | `{ konk, productIds, dateFrom, dateTo }`; cap **93d**      |
| `POST` | `/corrections/pack-flips/apply`    | same body; cap **366d**                                    |
| `POST` | `/corrections/band-spike/discover` | + `stockMin`/`stockMax`/`normalMax?`; cap **93d**          |
| `POST` | `/corrections/band-spike/correct`  | + `productId`, `band`, `apply`; cap **31d** (post-correct) |

Range over cap → `400` `{ error: "range_cap_exceeded", details: { kind, maxDays, actualDays } }`.
Inverted range → `400` `{ error: "invalid_date_range" }`.
