import { describe, expect, it } from 'vitest';
import { authUserSchema } from './auth.js';

describe('authUserSchema', () => {
  const user = {
    username: 'marchenko',
    role: 'admin' as const,
    displayName: 'Ivan Marchenko',
    avatarUrl: 'https://cdn.example/a.png',
  };

  it('parses a user and round-trips through JSON', () => {
    const parsed = authUserSchema.parse(JSON.parse(JSON.stringify(user)));
    expect(parsed).toEqual(user);
    expect(JSON.parse(JSON.stringify(authUserSchema.parse(user)))).toEqual(user);
  });

  it('accepts a null avatar and rejects a bad role or a missing name', () => {
    expect(authUserSchema.parse({ ...user, avatarUrl: null }).avatarUrl).toBeNull();
    expect(() => authUserSchema.parse({ ...user, role: 'PRIME' })).toThrow();
    expect(() => authUserSchema.parse({ username: 'marchenko', role: 'admin' })).toThrow();
  });
});
