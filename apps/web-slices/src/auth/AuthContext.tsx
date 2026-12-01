import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../api/client.js';
import { canWrite as roleCanWrite, type Role } from './roles.js';
import {
  clearRole,
  clearToken,
  getRole,
  getToken,
  hasToken,
  setRole,
  setToken,
} from './session.js';

type AuthContextValue = {
  isAuthenticated: boolean;
  role: Role | null;
  canWrite: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => hasToken());
  const [role, setRoleState] = useState<Role | null>(() => getRole());

  useEffect(() => {
    if (!hasToken()) return;
    let cancelled = false;
    void api
      .me()
      .then((me) => {
        if (cancelled) return;
        setRole(me.role);
        setRoleState(me.role);
        setIsAuthenticated(true);
      })
      .catch(() => {
        if (cancelled) return;
        clearToken();
        clearRole();
        setRoleState(null);
        setIsAuthenticated(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const result = await api.login({ username, password });
    setToken(result.token);
    setRole(result.user.role);
    setRoleState(result.user.role);
    setIsAuthenticated(true);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    clearRole();
    setRoleState(null);
    setIsAuthenticated(false);
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated,
      role,
      canWrite: roleCanWrite(role),
      login,
      logout,
    }),
    [isAuthenticated, role, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

/** Re-read token for non-React callers (e.g. query invalidation). */
export function peekAuthToken(): string | null {
  return getToken();
}
