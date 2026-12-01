import { describe, expect, it, vi } from 'vitest';
import { createTelegramNotifier, resolveNotifierFromEnv } from './telegramNotifier.js';

describe('telegramNotifier', () => {
  it('posts sendMessage when configured', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('{}', { status: 200 }));
    const notifier = createTelegramNotifier({
      botToken: 'tok',
      chatId: '123',
      fetchImpl,
    });
    await notifier.notify('hello');
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(String(url)).toContain('/bottok/sendMessage');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      chat_id: '123',
      text: 'hello',
    });
  });

  it('resolveNotifierFromEnv is noop without credentials', () => {
    const resolved = resolveNotifierFromEnv({});
    expect(resolved.mode).toBe('noop');
    expect(resolved.notifier).toBeNull();
  });
});
