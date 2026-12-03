import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp, loginToken } from '../test/createTestApp.js';

const MULTI_USERS = JSON.stringify([
  { username: 'admin', password: 'admin', role: 'admin' },
  { username: 'editor', password: 'editor', role: 'editor' },
  { username: 'viewer', password: 'viewer', role: 'viewer' },
]);

describe('requireRole gating', () => {
  it('viewer can GET catalog but not POST', async () => {
    const { app } = await createTestApp({ authUsersJson: MULTI_USERS });
    const token = await loginToken(app, 'viewer', 'viewer');
    const auth = { authorization: `Bearer ${token}` };

    const list = await request(app).get('/catalog/konks').set(auth);
    expect(list.status).toBe(200);

    const create = await request(app)
      .post('/catalog/konks')
      .set(auth)
      .send({ name: 'x', title: 'X', url: 'https://x.example' });
    expect(create.status).toBe(403);
    expect(create.body.error).toBe('forbidden');
  });

  it('editor can write catalog but not browser-debug', async () => {
    const { app } = await createTestApp({ authUsersJson: MULTI_USERS });
    const token = await loginToken(app, 'editor', 'editor');
    const auth = { authorization: `Bearer ${token}` };

    const create = await request(app)
      .post('/catalog/konks')
      .set(auth)
      .send({ name: 'edkonk', title: 'Ed', url: 'https://ed.example' });
    expect(create.status).toBe(201);

    const debug = await request(app)
      .post('/browser-debug/parse-sku')
      .set(auth)
      .send({ konk: 'edkonk', html: '<html></html>' });
    expect(debug.status).toBe(403);
  });

  it('admin can use browser-debug', async () => {
    const { app } = await createTestApp({ authUsersJson: MULTI_USERS });
    const token = await loginToken(app, 'admin', 'admin');
    const auth = { authorization: `Bearer ${token}` };

    const debug = await request(app).post('/browser-debug/parse-sku').set(auth).send({
      konk: 'sharte',
      html: '<html><body></body></html>',
      url: 'https://example.com/p/1',
    });
    // parse may 400 on empty body; must not be 401/403
    expect(debug.status).not.toBe(401);
    expect(debug.status).not.toBe(403);
  });

  it('login and me return role', async () => {
    const { app } = await createTestApp({ authUsersJson: MULTI_USERS });
    const login = await request(app)
      .post('/auth/login')
      .send({ username: 'viewer', password: 'viewer' });
    expect(login.status).toBe(200);
    expect(login.body.user).toEqual({
      username: 'viewer',
      role: 'viewer',
      displayName: 'viewer',
      avatarUrl: null,
    });

    const me = await request(app)
      .get('/auth/me')
      .set('authorization', `Bearer ${login.body.token}`);
    expect(me.body).toEqual({
      username: 'viewer',
      role: 'viewer',
      displayName: 'viewer',
      avatarUrl: null,
    });
  });
});
