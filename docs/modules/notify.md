# Notifications

Port: `Notifier` in `@balloons/domain` (`notify(message)`).

| Adapter                   | Where                   | When                                      |
| ------------------------- | ----------------------- | ----------------------------------------- |
| `createNoOpNotifier`      | default                 | tests / missing env                       |
| `createRecordingNotifier` | unit tests              | assert messages                           |
| `createTelegramNotifier`  | `apps/api` when env set | `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` |

Wired on terminal **slice** and **excel** jobs (completed / ready / failed / cancelled).

Rule: never call live Telegram from unit/integration tests — inject Recording/NoOp only.
