import { z } from 'zod';
import type { MemoryUser } from './authService.js';
import { ROLES } from './roles.js';

const authUserSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  role: z.enum(ROLES),
});

const authUsersSchema = z.array(authUserSchema).min(1);

export type ResolveUsersInput = {
  authUsersJson?: string | undefined;
  username?: string | undefined;
  password?: string | undefined;
};

/**
 * Prefer `AUTH_USERS` JSON array; otherwise single user from username/password (role admin).
 */
export function resolveAuthUsers(input: ResolveUsersInput = {}): MemoryUser[] {
  const raw = input.authUsersJson !== undefined ? input.authUsersJson : process.env.AUTH_USERS;
  if (raw !== undefined && raw.trim() !== '') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      throw new Error('AUTH_USERS must be valid JSON');
    }
    return authUsersSchema.parse(parsed);
  }

  const username = input.username ?? process.env.AUTH_USERNAME ?? 'admin';
  const password = input.password ?? process.env.AUTH_PASSWORD ?? 'admin';
  return [{ username, password, role: 'admin' }];
}
