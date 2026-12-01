import { SignJWT, jwtVerify } from 'jose';
import { isRole, type Role } from './roles.js';

export type MemoryUser = {
  username: string;
  password: string;
  role: Role;
};

export type AuthUser = {
  username: string;
  role: Role;
};

export type AuthService = {
  login(
    username: string,
    password: string,
  ): Promise<{ token: string; username: string; role: Role } | null>;
  verify(token: string): Promise<AuthUser | null>;
};

export type CreateAuthServiceOptions = {
  users: MemoryUser[];
  jwtSecret: string;
  /** Token lifetime, e.g. '12h'. */
  expiresIn?: string;
};

export function createAuthService(options: CreateAuthServiceOptions): AuthService {
  const secret = new TextEncoder().encode(options.jwtSecret);
  const byUsername = new Map(options.users.map((u) => [u.username, u]));
  const expiresIn = options.expiresIn ?? '12h';

  return {
    async login(username, password) {
      const user = byUsername.get(username);
      if (!user || user.password !== password) return null;
      const token = await new SignJWT({ sub: user.username, role: user.role })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(expiresIn)
        .sign(secret);
      return { token, username: user.username, role: user.role };
    },
    async verify(token) {
      try {
        const { payload } = await jwtVerify(token, secret);
        const username = typeof payload.sub === 'string' ? payload.sub : null;
        if (!username) return null;
        const user = byUsername.get(username);
        if (!user) return null;
        const claimRole = payload.role;
        const role = isRole(claimRole) ? claimRole : user.role;
        return { username, role };
      } catch {
        return null;
      }
    },
  };
}
