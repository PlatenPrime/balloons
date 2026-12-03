import { describe, expect, it } from 'vitest';
import { isRole, roleAtLeast } from './roles.js';
import { resolveAuthUsers } from './resolveUsers.js';
import { createAuthService } from './authService.js';

describe('roles', () => {
  it('ranks admin > editor > viewer', () => {
    expect(roleAtLeast('admin', 'viewer')).toBe(true);
    expect(roleAtLeast('editor', 'editor')).toBe(true);
    expect(roleAtLeast('viewer', 'editor')).toBe(false);
    expect(isRole('admin')).toBe(true);
    expect(isRole('nope')).toBe(false);
  });
});

describe('resolveAuthUsers', () => {
  it('parses AUTH_USERS JSON', () => {
    const users = resolveAuthUsers({
      authUsersJson: JSON.stringify([
        { username: 'v', password: 'v', role: 'viewer' },
        { username: 'e', password: 'e', role: 'editor' },
      ]),
    });
    expect(users).toHaveLength(2);
    expect(users[0]?.role).toBe('viewer');
  });

  it('falls back to single admin user', () => {
    const users = resolveAuthUsers({ username: 'boss', password: 'secret' });
    expect(users).toEqual([{ username: 'boss', password: 'secret', role: 'admin' }]);
  });
});

describe('createAuthService role claims', () => {
  it('embeds role in login and verify', async () => {
    const auth = createAuthService({
      users: [{ username: 'ed', password: 'ed', role: 'editor' }],
      jwtSecret: 'test-secret',
    });
    const login = await auth.login('ed', 'ed');
    expect(login?.role).toBe('editor');
    const verified = await auth.verify(login!.token);
    expect(verified).toEqual({
      username: 'ed',
      role: 'editor',
      displayName: 'ed',
      avatarUrl: null,
    });
  });
});
