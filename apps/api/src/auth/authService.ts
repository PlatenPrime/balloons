import { SignJWT, jwtVerify } from 'jose';
import { profileFromUsername, readProfileClaim, type UserProfile } from './profile.js';
import { isRole, type Role } from './roles.js';

export type MemoryUser = {
  username: string;
  password: string;
  role: Role;
};

export type AuthUser = UserProfile & {
  username: string;
  role: Role;
};

export type AuthService = {
  login(username: string, password: string): Promise<(AuthUser & { token: string }) | null>;
  verify(token: string): Promise<AuthUser | null>;
};

export type CredentialsVerifier = (username: string, password: string) => Promise<AuthUser | null>;

export type CreateAuthServiceOptions = {
  jwtSecret: string;
  /** Token lifetime, e.g. '12h'. */
  expiresIn?: string;
  /**
   * In-memory plaintext users (env / tests).
   * Ignored when `verifyCredentials` is set.
   */
  users?: MemoryUser[];
  /**
   * External verifier (e.g. WH Mongo + bcrypt).
   * When set, JWT verify trusts role claim (no live user map).
   */
  verifyCredentials?: CredentialsVerifier;
};

export function createAuthService(options: CreateAuthServiceOptions): AuthService {
  const secret = new TextEncoder().encode(options.jwtSecret);
  const byUsername = new Map((options.users ?? []).map((u) => [u.username, u]));
  const expiresIn = options.expiresIn ?? '12h';
  const externalVerify = options.verifyCredentials;
  const trustJwtClaims = Boolean(externalVerify);

  const resolveUser: CredentialsVerifier =
    externalVerify ??
    (async (username, password) => {
      const user = byUsername.get(username);
      if (!user || user.password !== password) return null;
      return { username: user.username, role: user.role, ...profileFromUsername(user.username) };
    });

  return {
    async login(username, password) {
      const user = await resolveUser(username, password);
      if (!user) return null;
      const token = await new SignJWT({
        sub: user.username,
        role: user.role,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
      })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(expiresIn)
        .sign(secret);
      return { token, ...user };
    },
    async verify(token) {
      try {
        const { payload } = await jwtVerify(token, secret);
        const username = typeof payload.sub === 'string' ? payload.sub : null;
        if (!username) return null;
        const claimRole = payload.role;
        const profile = readProfileClaim(payload, username);
        if (trustJwtClaims) {
          if (!isRole(claimRole)) return null;
          return { username, role: claimRole, ...profile };
        }
        const user = byUsername.get(username);
        if (!user) return null;
        const role = isRole(claimRole) ? claimRole : user.role;
        return { username, role, ...profile };
      } catch {
        return null;
      }
    },
  };
}
