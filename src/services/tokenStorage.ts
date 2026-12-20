import type { ApiTokenPair } from '../types/api';

const ACCESS_KEY = 'nyc_mm_access_token';
const REFRESH_KEY = 'nyc_mm_refresh_token';

/**
 * Storage helper for Simple JWT tokens.
 *
 * Security note: storing bearer tokens in localStorage keeps sessions across
 * reloads in a static SPA, but makes tokens readable by any script running in
 * the same origin (XSS risk). Mitigation: keep strict output escaping / zero
 * dangerouslySetInnerHTML, short access-token lifetimes (15 min), refresh token
 * rotation with server-side blacklisting, and migrate to HttpOnly Secure cookies
 * when frontend and backend are served from a shared site with CSRF protection.
 */
export const tokenStorage = {
  getAccess(): string | null {
    try {
      return window.localStorage.getItem(ACCESS_KEY);
    } catch {
      return null;
    }
  },

  getRefresh(): string | null {
    try {
      return window.localStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  },

  setTokens(tokens: ApiTokenPair): void {
    try {
      window.localStorage.setItem(ACCESS_KEY, tokens.access);
      window.localStorage.setItem(REFRESH_KEY, tokens.refresh);
    } catch {
      // Ignore storage quota or restricted-context errors
    }
  },

  clear(): void {
    try {
      window.localStorage.removeItem(ACCESS_KEY);
      window.localStorage.removeItem(REFRESH_KEY);
    } catch {
      // Ignore storage access errors
    }
  },
};
