import { describe, expect, it } from 'vitest';
import { profileFromUsername, profileFromWh, readProfileClaim } from './profile.js';

describe('profileFromWh', () => {
  it('uses fullname and an http(s) photo', () => {
    expect(
      profileFromWh({
        username: 'marchenko',
        fullname: '  Ivan Marchenko  ',
        photo: 'https://cdn.example/a.png',
      }),
    ).toEqual({
      displayName: 'Ivan Marchenko',
      avatarUrl: 'https://cdn.example/a.png',
    });
    expect(
      profileFromWh({
        username: 'marchenko',
        fullname: 'Ivan',
        photo: 'http://cdn.example/a.png',
      }).avatarUrl,
    ).toBe('http://cdn.example/a.png');
  });

  it('falls back to username and drops a non-http photo', () => {
    expect(
      profileFromWh({
        username: 'marchenko',
        fullname: '   ',
        photo: '/local/a.png',
      }),
    ).toEqual({ displayName: 'marchenko', avatarUrl: null });
    expect(profileFromWh({ username: 'marchenko', fullname: 1, photo: null })).toEqual({
      displayName: 'marchenko',
      avatarUrl: null,
    });
  });
});

describe('profileFromUsername', () => {
  it('uses the username and no avatar', () => {
    expect(profileFromUsername('admin')).toEqual({ displayName: 'admin', avatarUrl: null });
  });
});

describe('readProfileClaim', () => {
  it('reads trimmed claims from a JWT-like object', () => {
    expect(
      readProfileClaim(
        { sub: 'marchenko', displayName: '  Ivan  ', avatarUrl: 'https://cdn.example/a.png' },
        'marchenko',
      ),
    ).toEqual({ displayName: 'Ivan', avatarUrl: 'https://cdn.example/a.png' });
  });

  it('falls back when claims are missing or not http', () => {
    expect(readProfileClaim({ role: 'admin' }, 'admin')).toEqual({
      displayName: 'admin',
      avatarUrl: null,
    });
    expect(readProfileClaim({ displayName: '  ', avatarUrl: 'ftp://x' }, 'admin')).toEqual({
      displayName: 'admin',
      avatarUrl: null,
    });
  });
});
