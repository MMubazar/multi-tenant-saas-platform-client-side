'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, setSessionExpiredHandler, tenantStore, tokenStore } from '@/lib/api-client';
import { hasAnyPermission, hasPermission, hexToHsl } from '@/lib/utils';
import type { CurrentUser, LoginResult, TenantContext } from '@/types/api';

interface AuthContextValue {
  user: CurrentUser | null;
  tenant: TenantContext | null;
  /** True until the initial silent-refresh + /auth/me round trip settles. */
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (input: { email: string; password: string; rememberMe?: boolean; tenantId?: string }) => Promise<LoginResult>;
  completeTwoFactor: (challengeToken: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  can: (permission: string) => boolean;
  canAny: (permissions: string[]) => boolean;
  setSession: (accessToken: string, user: CurrentUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [tenant, setTenant] = useState<TenantContext | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const queryClient = useQueryClient();

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setTenant(null);
    queryClient.clear();
  }, [queryClient]);

  const loadCurrentUser = useCallback(async () => {
    const result = await api.get<{ user: CurrentUser; tenant: TenantContext | null }>('/auth/me');
    setUser(result.user);
    setTenant(result.tenant);
    if (result.tenant) tenantStore.set(result.tenant.id);
    return result;
  }, []);

  /**
   * On mount the access token is gone (it only ever lived in memory), but the
   * httpOnly refresh cookie may still be valid — so we attempt one silent
   * refresh before deciding the visitor is logged out. This is what makes a
   * page reload keep you signed in without persisting a credential to disk.
   */
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      tenantStore.restore();

      try {
        const { tokens } = await api.post<{ tokens: { accessToken: string } }>('/auth/refresh', {});
        tokenStore.set(tokens.accessToken);
        if (!cancelled) await loadCurrentUser();
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, [clearSession, loadCurrentUser]);

  // The axios interceptor calls this when a refresh finally fails.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearSession();
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        toast.error('Your session has expired. Please sign in again.');
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      }
    });
  }, [clearSession, router]);

  /** Applies the tenant's brand colour to the CSS variables Tailwind reads. */
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const primary = (tenant as unknown as { branding?: { primaryColor?: string } })?.branding?.primaryColor;
    if (!primary) return;

    const hsl = hexToHsl(primary);
    if (hsl) {
      document.documentElement.style.setProperty('--primary', hsl);
      document.documentElement.style.setProperty('--ring', hsl);
    }
  }, [tenant]);

  const setSession = useCallback(
    (accessToken: string, nextUser: CurrentUser) => {
      tokenStore.set(accessToken);
      setUser(nextUser);
      if (nextUser.tenantId) tenantStore.set(nextUser.tenantId);
      void loadCurrentUser().catch(() => undefined);
    },
    [loadCurrentUser],
  );

  const login: AuthContextValue['login'] = useCallback(
    async (input) => {
      const result = await api.post<LoginResult>('/auth/login', input);

      if ('twoFactorRequired' in result) return result;

      setSession(result.tokens.accessToken, result.user);
      return result;
    },
    [setSession],
  );

  const completeTwoFactor: AuthContextValue['completeTwoFactor'] = useCallback(
    async (challengeToken, code) => {
      const result = await api.post<{ user: CurrentUser; tokens: { accessToken: string } }>('/auth/2fa/verify', {
        challengeToken,
        code,
      });
      setSession(result.tokens.accessToken, result.user);
    },
    [setSession],
  );

  const logout: AuthContextValue['logout'] = useCallback(async () => {
    // Best-effort: even if the call fails, drop local state so the UI is honest.
    await api.post('/auth/logout').catch(() => undefined);
    clearSession();
    tenantStore.set(null);
    router.replace('/login');
  }, [clearSession, router]);

  const refreshUser = useCallback(async () => {
    await loadCurrentUser();
  }, [loadCurrentUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      tenant,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      completeTwoFactor,
      logout,
      refreshUser,
      can: (permission: string) => hasPermission(user?.permissions, permission),
      canAny: (permissions: string[]) => hasAnyPermission(user?.permissions, permissions),
      setSession,
    }),
    [user, tenant, isLoading, login, completeTwoFactor, logout, refreshUser, setSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}

/** Convenience hook for permission-gated UI. */
export function usePermission(permission: string): boolean {
  return useAuth().can(permission);
}
