import type { Notifier } from '@balloons/domain';

export type TelegramNotifierOptions = {
  botToken: string;
  chatId: string;
  /** Injectable fetch for tests. */
  fetchImpl?: typeof fetch;
};

/**
 * Live Telegram Bot API adapter. Only construct when token + chatId are set.
 */
export function createTelegramNotifier(options: TelegramNotifierOptions): Notifier {
  const fetchImpl = options.fetchImpl ?? fetch;
  const url = `https://api.telegram.org/bot${options.botToken}/sendMessage`;

  return {
    async notify(message) {
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: options.chatId,
          text: message.slice(0, 4000),
          disable_web_page_preview: true,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`telegram_notify_failed:${res.status}:${body.slice(0, 200)}`);
      }
    },
  };
}

export function resolveNotifierFromEnv(env: NodeJS.ProcessEnv = process.env): {
  notifier: Notifier | null;
  mode: 'telegram' | 'noop';
} {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  if (token && chatId) {
    return {
      notifier: createTelegramNotifier({ botToken: token, chatId }),
      mode: 'telegram',
    };
  }
  return { notifier: null, mode: 'noop' };
}
