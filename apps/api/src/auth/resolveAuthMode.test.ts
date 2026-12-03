import { describe, expect, it } from 'vitest';
import { hasExplicitAuthUsers, resolveAuthMode } from './resolveAuthMode.js';

describe('resolveAuthMode', () => {
  it('prefers AUTH_USERS over analytics Mongo', () => {
    const mode = resolveAuthMode({
      authUsersJson: JSON.stringify([{ username: 'v', password: 'v', role: 'viewer' }]),
      analyticsMongoUri: 'mongodb://example/live',
    });
    expect(mode).toEqual({
      kind: 'memory',
      users: [{ username: 'v', password: 'v', role: 'viewer' }],
    });
  });

  it('uses mongo when analytics URI is set and AUTH_USERS is absent', () => {
    expect(
      resolveAuthMode({
        analyticsMongoUri: 'mongodb://example/live',
      }),
    ).toEqual({ kind: 'mongo' });
  });

  it('falls back to single admin when neither AUTH_USERS nor analytics URI', () => {
    const mode = resolveAuthMode({ username: 'boss', password: 'secret' });
    expect(mode).toEqual({
      kind: 'memory',
      users: [{ username: 'boss', password: 'secret', role: 'admin' }],
    });
  });

  it('detects explicit AUTH_USERS', () => {
    expect(hasExplicitAuthUsers({ authUsersJson: '[{}]' })).toBe(true);
    expect(hasExplicitAuthUsers({ authUsersJson: '   ' })).toBe(false);
    expect(hasExplicitAuthUsers({})).toBe(false);
  });
});
