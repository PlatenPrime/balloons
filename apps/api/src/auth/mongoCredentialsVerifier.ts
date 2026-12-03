import { COLLECTIONS } from '@balloons/mongo';
import bcrypt from 'bcryptjs';
import { ObjectId, type Db } from 'mongodb';
import type { AuthUser } from './authService.js';
import { mapWhRoleToBalloons } from './mapWhRole.js';
import { profileFromWh } from './profile.js';

type WhUserDoc = {
  username: string;
  password: string;
  fullname?: string;
  photo?: string;
  role?: unknown;
};

type WhRoleDoc = {
  _id: ObjectId;
  value: string;
};

function roleFieldToString(roleField: unknown): string | null {
  if (roleField == null) return null;
  if (typeof roleField === 'string') return roleField;
  if (roleField instanceof ObjectId) return roleField.toHexString();
  if (typeof roleField === 'object' && roleField !== null && 'toHexString' in roleField) {
    const fn = (roleField as { toHexString?: () => string }).toHexString;
    if (typeof fn === 'function') return fn.call(roleField);
  }
  return String(roleField);
}

async function resolveWhRoleValue(db: Db, roleField: unknown): Promise<string> {
  const raw = roleFieldToString(roleField);
  if (raw == null || raw.trim() === '') return 'USER';
  const trimmed = raw.trim();
  // Plain role string (USER / EDITOR / ADMIN / PRIME)
  if (!/^[a-fA-F0-9]{24}$/.test(trimmed)) return trimmed;
  // ObjectId ref → roles.value
  const rolesName = COLLECTIONS.roles;
  if (!rolesName) {
    throw new Error('COLLECTIONS.roles is missing — rebuild @balloons/mongo');
  }
  const doc = await db.collection<WhRoleDoc>(rolesName).findOne({
    _id: new ObjectId(trimmed),
  });
  return doc?.value ?? 'USER';
}

/**
 * RO credentials check against WH `users` collection (bcrypt hashes; salt is inside the hash).
 */
export function createMongoCredentialsVerifier(
  db: Db,
): (username: string, password: string) => Promise<AuthUser | null> {
  const usersName = COLLECTIONS.users;
  if (!usersName) {
    throw new Error('COLLECTIONS.users is missing — rebuild @balloons/mongo');
  }
  const users = db.collection<WhUserDoc>(usersName);

  return async (username, password) => {
    const doc = await users.findOne({ username });
    if (!doc?.password || typeof doc.password !== 'string') return null;
    const ok = await bcrypt.compare(password, doc.password);
    if (!ok) return null;
    const whRole = await resolveWhRoleValue(db, doc.role);
    const role = mapWhRoleToBalloons(whRole);
    if (!role) return null;
    return {
      username: doc.username,
      role,
      ...profileFromWh({ username: doc.username, fullname: doc.fullname, photo: doc.photo }),
    };
  };
}
