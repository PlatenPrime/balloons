import type { Role } from './roles.js';

export const AUTH_TOKEN_KEY = 'balloons.web-analytics.token';
export const AUTH_ROLE_KEY = 'balloons.web-analytics.role';

export type TokenStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

export function getToken(storage: TokenStorage = localStorage): string | null {
  return storage.getItem(AUTH_TOKEN_KEY);
}

export function setToken(token: string, storage: TokenStorage = localStorage): void {
  storage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearToken(storage: TokenStorage = localStorage): void {
  storage.removeItem(AUTH_TOKEN_KEY);
}

export function hasToken(storage: TokenStorage = localStorage): boolean {
  const token = getToken(storage);
  return typeof token === 'string' && token.length > 0;
}

export function getRole(storage: TokenStorage = localStorage): Role | null {
  const value = storage.getItem(AUTH_ROLE_KEY);
  if (value === 'viewer' || value === 'editor' || value === 'admin') return value;
  return null;
}

export function setRole(role: Role, storage: TokenStorage = localStorage): void {
  storage.setItem(AUTH_ROLE_KEY, role);
}

export function clearRole(storage: TokenStorage = localStorage): void {
  storage.removeItem(AUTH_ROLE_KEY);
}
