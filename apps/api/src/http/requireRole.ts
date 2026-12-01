import type { NextFunction, Response } from 'express';
import { roleAtLeast, type Role } from '../auth/roles.js';
import { HttpError } from './errors.js';
import type { AuthedRequest } from './requireAuth.js';

export function createRequireRole(required: Role) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    try {
      const user = req.user;
      if (!user) throw new HttpError(401, 'unauthorized');
      if (!roleAtLeast(user.role, required)) throw new HttpError(403, 'forbidden');
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** Allow GET/HEAD/OPTIONS for any authed role; mutating methods need editor+. */
export function createRequireWriteRole() {
  const requireEditor = createRequireRole('editor');
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    requireEditor(req, res, next);
  };
}
