import bcrypt from 'bcryptjs';
import { describe, expect, it } from 'vitest';
import { createAuthService } from './authService.js';

describe('createAuthService with verifyCredentials', () => {
  it('issues JWT from external verifier and trusts role claims on verify', async () => {
    const hash = bcrypt.hashSync('live-pw', 7);
    const auth = createAuthService({
      jwtSecret: 'mongo-auth-secret',
      verifyCredentials: async (username, password) => {
        if (username !== 'marchenko') return null;
        if (!(await bcrypt.compare(password, hash))) return null;
        return {
          username: 'marchenko',
          role: 'editor',
          displayName: 'Marchenko',
          avatarUrl: 'https://cdn.example/a.png',
        };
      },
    });

    expect(await auth.login('marchenko', 'wrong')).toBeNull();
    const login = await auth.login('marchenko', 'live-pw');
    expect(login?.username).toBe('marchenko');
    expect(login?.role).toBe('editor');
    expect(login?.token).toBeTypeOf('string');

    const verified = await auth.verify(login!.token);
    expect(verified).toEqual({
      username: 'marchenko',
      role: 'editor',
      displayName: 'Marchenko',
      avatarUrl: 'https://cdn.example/a.png',
    });
  });
});
