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
  clearProfile,
  clearRole,
  clearToken,
  getProfile,
  getRole,
  getToken,
  hasToken,
  setProfile,
  setRole,
  setToken,
  type StoredProfile,
} from './session.js';

type AuthContextValue = {
  isAuthenticated: boolean;
  role: Role | null;
  profile: StoredProfile | null;
  canWrite: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => hasToken());
  const [role, setRoleState] = useState<Role | null>(() => getRole());
  const [profile, setProfileState] = useState<StoredProfile | null>(() => getProfile());

  const applyProfile = useCallback((next: StoredProfile) => {
    setProfile(next);
    setProfileState(next);
  }, []);

  useEffect(() => {
    if (!hasToken()) return;
    let cancelled = false;
    void api
      .me()
      .then((me) => {
        if (cancelled) return;
        setRole(me.role);
        setRoleState(me.role);
        applyProfile({ displayName: me.displayName, avatarUrl: me.avatarUrl });
        setIsAuthenticated(true);
      })
      .catch(() => {
        if (cancelled) return;
        clearToken();
        clearRole();
        clearProfile();
        setRoleState(null);
        setProfileState(null);
        setIsAuthenticated(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyProfile]);

  const login = useCallback(
    async (username: string, password: string) => {
      const result = await api.login({ username, password });
      setToken(result.token);
      setRole(result.user.role);
      setRoleState(result.user.role);
      applyProfile({
        displayName: result.user.displayName,
        avatarUrl: result.user.avatarUrl,
      });
      setIsAuthenticated(true);
    },
    [applyProfile],
  );

  const logout = useCallback(() => {
    clearToken();
    clearRole();
    clearProfile();
    setRoleState(null);
    setProfileState(null);
    setIsAuthenticated(false);
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated,
      role,
      profile,
      canWrite: roleCanWrite(role),
      login,
      logout,
    }),
    [isAuthenticated, role, profile, login, logout],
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
