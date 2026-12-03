import { COLLECTIONS } from '@balloons/mongo';
import bcrypt from 'bcryptjs';
import { ObjectId } from 'mongodb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMongoCredentialsVerifier } from './mongoCredentialsVerifier.js';

// Use mongodb-memory-server via @balloons/mongo internal test helper when available.
// Fall back: dynamic import of package test util through relative path is not exported —
// seed via connectMongo + MongoMemoryServer from the mongo package's dependency.
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectMongo, type MongoHandles } from '@balloons/mongo';

describe('createMongoCredentialsVerifier', () => {
  let server: MongoMemoryServer;
  let handles: MongoHandles;

  beforeEach(async () => {
    server = await MongoMemoryServer.create();
    handles = await connectMongo(server.getUri());
  });

  afterEach(async () => {
    await handles.close();
    await server.stop();
  });

  it('accepts bcrypt password and maps WH role', async () => {
    const hash = bcrypt.hashSync('secret', 7);
    await handles.db.collection(COLLECTIONS.users).insertOne({
      username: 'marchenko',
      fullname: 'Marchenko',
      password: hash,
      role: 'EDITOR',
    });

    const verify = createMongoCredentialsVerifier(handles.db);
    await expect(verify('marchenko', 'secret')).resolves.toEqual({
      username: 'marchenko',
      role: 'editor',
      displayName: 'Marchenko',
      avatarUrl: null,
    });
    await expect(verify('marchenko', 'wrong')).resolves.toBeNull();
    await expect(verify('missing', 'secret')).resolves.toBeNull();
  });

  it('resolves role ObjectId via roles collection; defaults empty role to USER', async () => {
    const roleId = new ObjectId();
    await handles.db.collection(COLLECTIONS.roles).insertOne({
      _id: roleId,
      value: 'ADMIN',
      name: 'Admin',
    });
    const hash = bcrypt.hashSync('pw', 7);
    await handles.db.collection(COLLECTIONS.users).insertOne({
      username: 'with-ref',
      fullname: 'Ref',
      password: hash,
      role: roleId, // BSON ObjectId, as stored by WH
    });
    await handles.db.collection(COLLECTIONS.users).insertOne({
      username: 'no-role',
      fullname: 'No Role',
      password: hash,
    });

    const verify = createMongoCredentialsVerifier(handles.db);
    await expect(verify('with-ref', 'pw')).resolves.toEqual({
      username: 'with-ref',
      role: 'admin',
      displayName: 'Ref',
      avatarUrl: null,
    });
    await expect(verify('no-role', 'pw')).resolves.toEqual({
      username: 'no-role',
      role: 'viewer',
      displayName: 'No Role',
      avatarUrl: null,
    });
  });

  it('rejects unknown WH roles', async () => {
    const hash = bcrypt.hashSync('pw', 7);
    await handles.db.collection(COLLECTIONS.users).insertOne({
      username: 'weird',
      fullname: 'Weird',
      password: hash,
      role: 'SUPER',
    });
    const verify = createMongoCredentialsVerifier(handles.db);
    await expect(verify('weird', 'pw')).resolves.toBeNull();
  });

  it('keeps http photo and drops a non-url photo', async () => {
    const hash = bcrypt.hashSync('pw', 7);
    await handles.db.collection(COLLECTIONS.users).insertOne({
      username: 'with-photo',
      fullname: 'With Photo',
      password: hash,
      role: 'USER',
      photo: 'https://cdn.example/me.jpg',
    });
    await handles.db.collection(COLLECTIONS.users).insertOne({
      username: 'bad-photo',
      fullname: '',
      password: hash,
      role: 'USER',
      photo: '/local/me.jpg',
    });
    const verify = createMongoCredentialsVerifier(handles.db);
    await expect(verify('with-photo', 'pw')).resolves.toMatchObject({
      displayName: 'With Photo',
      avatarUrl: 'https://cdn.example/me.jpg',
    });
    await expect(verify('bad-photo', 'pw')).resolves.toMatchObject({
      displayName: 'bad-photo',
      avatarUrl: null,
    });
  });
});
