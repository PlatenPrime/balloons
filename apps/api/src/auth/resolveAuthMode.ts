import type { MemoryUser } from './authService.js';
import { resolveAuthUsers, type ResolveUsersInput } from './resolveUsers.js';

export type AuthMode = { kind: 'memory'; users: MemoryUser[] } | { kind: 'mongo' };

export type ResolveAuthModeInput = ResolveUsersInput & {
  /** When set and AUTH_USERS is absent, use WH Mongo users + bcrypt. */
  analyticsMongoUri?: string | undefined;
};

function readAuthUsersRaw(input: ResolveUsersInput): string | undefined {
  return input.authUsersJson !== undefined ? input.authUsersJson : process.env.AUTH_USERS;
}

/** True when AUTH_USERS / authUsersJson is a non-empty override. */
export function hasExplicitAuthUsers(input: ResolveUsersInput = {}): boolean {
  const raw = readAuthUsersRaw(input);
  return raw !== undefined && raw.trim() !== '';
}

/**
 * 1. AUTH_USERS → plaintext memory
 * 2. else ANALYTICS_MONGO_URI → WH Mongo users
 * 3. else AUTH_USERNAME / AUTH_PASSWORD (default admin/admin)
 */
export function resolveAuthMode(input: ResolveAuthModeInput = {}): AuthMode {
  if (hasExplicitAuthUsers(input)) {
    return { kind: 'memory', users: resolveAuthUsers(input) };
  }
  if (input.analyticsMongoUri) {
    return { kind: 'mongo' };
  }
  return { kind: 'memory', users: resolveAuthUsers(input) };
}
