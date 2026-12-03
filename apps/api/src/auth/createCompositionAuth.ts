import type { Db } from 'mongodb';
import { createAuthService, type AuthService } from './authService.js';
import { createMongoCredentialsVerifier } from './mongoCredentialsVerifier.js';
import type { AuthMode } from './resolveAuthMode.js';

/**
 * Wire login for the process.
 * Mongo mode without a live analytics handle must fail: falling back to
 * `admin`/`admin` would hide a broken `ANALYTICS_MONGO_URI`.
 */
export function createCompositionAuth(params: {
  jwtSecret: string;
  authMode: AuthMode;
  analyticsDb: Db | null;
}): AuthService {
  if (params.authMode.kind === 'mongo') {
    if (!params.analyticsDb) {
      throw new Error(
        'ANALYTICS_MONGO_URI is set but analytics Mongo is not connected; refusing default admin credentials',
      );
    }
    return createAuthService({
      jwtSecret: params.jwtSecret,
      verifyCredentials: createMongoCredentialsVerifier(params.analyticsDb),
    });
  }
  return createAuthService({
    jwtSecret: params.jwtSecret,
    users: params.authMode.users,
  });
}
