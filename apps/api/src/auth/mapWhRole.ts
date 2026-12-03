import type { Role } from './roles.js';

/**
 * Map btw-wh-server role strings onto balloons roles.
 * Unknown / empty → null (reject login).
 */
export function mapWhRoleToBalloons(role: string | null | undefined): Role | null {
  if (role == null) return null;
  const normalized = role.trim().toUpperCase();
  switch (normalized) {
    case 'USER':
      return 'viewer';
    case 'EDITOR':
      return 'editor';
    case 'ADMIN':
    case 'PRIME':
      return 'admin';
    default:
      return null;
  }
}
