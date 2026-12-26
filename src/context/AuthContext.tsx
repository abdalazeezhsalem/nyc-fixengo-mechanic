import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { setAuthFailureHandler } from '../services/api';
import { authService } from '../services/authService';
import { USE_MOCK_API } from '../services/config';
import { tokenStorage } from '../services/tokenStorage';
import type { AuthUser, CustomerRegisterPayload, UserRole } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  loginCustomer: (email: string, password: string) => Promise<AuthUser>;
  loginWithGoogle: (credential: string) => Promise<AuthUser>;
  loginWithFacebook: (accessToken: string) => Promise<AuthUser>;
  registerCustomer: (payload: CustomerRegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (USE_MOCK_API) return false;
    return Boolean(tokenStorage.getAccess() || tokenStorage.getRefresh());
  });
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    setAuthFailureHandler((reason) => {
      setUser(null);
      setAuthNotice(reason ?? 'Your session has expired. Please sign in again.');
    });
    return () => {
      setAuthFailureHandler(null);
    };
  }, []);

  useEffect(() => {
    if (USE_MOCK_API) {
      setIsLoading(false);
      return;
    }

    const hasStoredTokens = Boolean(tokenStorage.getAccess() || tokenStorage.getRefresh());
    if (!hasStoredTokens) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    authService
      .fetchMe()
      .then((verifiedUser) => {
        if (!cancelled) {
          setUser(verifiedUser);
        }
      })
      .catch(() => {
        if (!cancelled) {
          tokenStorage.clear();
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await authService.login(email, password);
    setAuthNotice(null);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const loginCustomer = useCallback(async (email: string, password: string) => {
    const loggedIn = await authService.loginCustomer(email, password);
    setAuthNotice(null);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const loggedIn = await authService.loginWithGoogle(credential);
    setAuthNotice(null);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const loginWithFacebook = useCallback(async (accessToken: string) => {
    const loggedIn = await authService.loginWithFacebook(accessToken);
    setAuthNotice(null);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const registerCustomer = useCallback(async (payload: CustomerRegisterPayload) => {
    await authService.registerCustomer(payload);
    const loggedIn = await authService.loginCustomer(payload.email, payload.password);
    setAuthNotice(null);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setAuthNotice(null);
    }
  }, []);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        isAuthenticated: user !== null,
        isLoading,
        authNotice,
        clearAuthNotice,
        login,
        loginCustomer,
        loginWithGoogle,
        loginWithFacebook,
        registerCustomer,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
