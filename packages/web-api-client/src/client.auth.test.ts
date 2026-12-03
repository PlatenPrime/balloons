import { describe, expect, it, vi } from 'vitest';
import { createWebApiClient, WebApiClientError } from './client.js';

describe('createWebApiClient auth fail-fast', () => {
  it('does not fetch when auth is required and token is missing', async () => {
    const fetchMock = vi.fn();
    const client = createWebApiClient({
      baseUrl: 'http://api.test',
      getToken: () => null,
      fetch: fetchMock as unknown as typeof fetch,
    });

    await expect(client.listKonks()).rejects.toMatchObject({
      name: 'WebApiClientError',
      message: 'unauthorized',
      status: 401,
    } satisfies Partial<WebApiClientError>);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('still allows public login without token', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        token: 't',
        user: { username: 'admin', role: 'admin', displayName: 'admin', avatarUrl: null },
      }),
    );
    const client = createWebApiClient({
      baseUrl: 'http://api.test',
      getToken: () => null,
      fetch: fetchMock as unknown as typeof fetch,
    });

    const result = await client.login({ username: 'admin', password: 'admin' });
    expect(result.token).toBe('t');
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
