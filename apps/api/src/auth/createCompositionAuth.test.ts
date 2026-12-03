import { describe, expect, it } from 'vitest';
import { createCompositionAuth } from './createCompositionAuth.js';

describe('createCompositionAuth', () => {
  it('throws when mongo auth has no analytics db instead of using admin/admin', async () => {
    expect(() =>
      createCompositionAuth({
        jwtSecret: 'secret',
        authMode: { kind: 'mongo' },
        analyticsDb: null,
      }),
    ).toThrow(/refusing default admin credentials/);
  });

  it('uses the explicit memory users', async () => {
    const auth = createCompositionAuth({
      jwtSecret: 'secret',
      authMode: {
        kind: 'memory',
        users: [{ username: 'editor', password: 'editor', role: 'editor' }],
      },
      analyticsDb: null,
    });
    expect(await auth.login('admin', 'admin')).toBeNull();
    expect(await auth.login('editor', 'editor')).toMatchObject({
      username: 'editor',
      role: 'editor',
      displayName: 'editor',
    });
  });
});
