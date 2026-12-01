import type { Role } from '@balloons/web-api-client';

export type { Role };

export function canWrite(role: Role | null | undefined): boolean {
  return role === 'editor' || role === 'admin';
}

export function canAdmin(role: Role | null | undefined): boolean {
  return role === 'admin';
}
