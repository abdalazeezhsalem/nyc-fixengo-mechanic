import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import { mapUserFromApi } from './mappers';
import { tokenStorage } from './tokenStorage';
import type { AuthUser, CustomerRegisterPayload } from '../types';
import type { ApiTokenPair, ApiUser } from '../types/api';

async function fetchVerifiedUser(expectedRole?: AuthUser['role']): Promise<AuthUser> {
  const { data } = await apiClient.get<ApiUser>(API_ENDPOINTS.authMe);
  const user = mapUserFromApi(data);
  if (expectedRole && user.role !== expectedRole) {
    tokenStorage.clear();
    throw new Error(
      expectedRole === 'MECHANIC'
        ? 'You are not authorized to access the mechanic dashboard.'
        : 'You are not authorized to access the customer account.'
    );
  }
  return user;
}

let activeLogoutPromise: Promise<void> | null = null;

export interface LogoutDependencies {
  useMockApi?: boolean;
  post?: (
    url: string,
    body: { refresh: string },
    config?: { headers?: Record<string, string> }
  ) => Promise<unknown>;
  getAccess?: () => string | null;
  getRefresh?: () => string | null;
  clear?: () => void;
}

/**
 * Calls POST /api/auth/logout/ with the current refresh token (and access token
 * header) before clearing stored tokens. Concurrent calls share a single
 * in-flight request, and local tokens are always cleared even on error.
 */
export function performLogout(deps?: LogoutDependencies): Promise<void> {
  if (activeLogoutPromise) {
    return activeLogoutPromise;
  }

  const useMock = deps?.useMockApi ?? USE_MOCK_API;
  const post = deps?.post ?? ((url, body, config) => apiClient.post(url, body, config));
  const getAccess = deps?.getAccess ?? (() => tokenStorage.getAccess());
  const getRefresh = deps?.getRefresh ?? (() => tokenStorage.getRefresh());
  const clear = deps?.clear ?? (() => tokenStorage.clear());

  const promise = (async () => {
    const access = getAccess();
    const refresh = getRefresh()?.trim() || null;

    try {
      if (!useMock && refresh) {
        const config = access ? { headers: { Authorization: `Bearer ${access}` } } : undefined;
        await post(API_ENDPOINTS.authLogout, { refresh }, config);
      }
    } catch {
      // Never block local logout or leak token details if the server request fails.
    } finally {
      clear();
    }
  })();

  activeLogoutPromise = promise;
  void promise.finally(() => {
    if (activeLogoutPromise === promise) {
      activeLogoutPromise = null;
    }
  });

  return promise;
}

export const authService = {
  async fetchMe(): Promise<AuthUser> {
    if (USE_MOCK_API) {
      throw new Error('Authentication requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
    return fetchVerifiedUser();
  },

  async login(email: string, password: string): Promise<AuthUser> {
    if (USE_MOCK_API) {
      throw new Error('Authentication requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
    const { data } = await apiClient.post<ApiTokenPair>(API_ENDPOINTS.authToken, {
      email: email.trim().toLowerCase(),
      password,
    });
    if (!data?.access || !data?.refresh) {
      throw new Error('The server did not return valid authentication tokens.');
    }
    tokenStorage.setTokens(data);
    try {
      return await fetchVerifiedUser('MECHANIC');
    } catch (err) {
      tokenStorage.clear();
      throw err;
    }
  },

  async loginCustomer(email: string, password: string): Promise<AuthUser> {
    if (USE_MOCK_API) {
      throw new Error('Authentication requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
    const { data } = await apiClient.post<ApiTokenPair>(API_ENDPOINTS.customerLogin, {
      email: email.trim().toLowerCase(),
      password,
    });
    if (!data?.access || !data?.refresh) {
      throw new Error('The server did not return valid authentication tokens.');
    }
    tokenStorage.setTokens(data);
    try {
      return await fetchVerifiedUser('CUSTOMER');
    } catch (err) {
      tokenStorage.clear();
      throw err;
    }
  },

  async loginWithGoogle(credential: string): Promise<AuthUser> {
    if (USE_MOCK_API) {
      throw new Error('Google sign-in requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
    const { data } = await apiClient.post<ApiTokenPair>(API_ENDPOINTS.authGoogle, {
      credential,
    });
    if (!data?.access || !data?.refresh) {
      throw new Error('The server did not return valid authentication tokens.');
    }
    tokenStorage.setTokens(data);
    try {
      return await fetchVerifiedUser('CUSTOMER');
    } catch (err) {
      tokenStorage.clear();
      throw err;
    }
  },

  async loginWithFacebook(accessToken: string): Promise<AuthUser> {
    if (USE_MOCK_API) {
      throw new Error('Facebook sign-in requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
    const { data } = await apiClient.post<ApiTokenPair>(API_ENDPOINTS.authFacebook, {
      access_token: accessToken,
    });
    if (!data?.access || !data?.refresh) {
      throw new Error('The server did not return valid authentication tokens.');
    }
    tokenStorage.setTokens(data);
    try {
      return await fetchVerifiedUser('CUSTOMER');
    } catch (err) {
      tokenStorage.clear();
      throw err;
    }
  },

  async registerCustomer(payload: CustomerRegisterPayload): Promise<AuthUser> {
    if (USE_MOCK_API) {
      throw new Error('Registration requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
    const { data } = await apiClient.post<ApiUser>(API_ENDPOINTS.authRegister, {
      username: payload.username.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      first_name: payload.firstName.trim(),
      last_name: payload.lastName.trim(),
      ...(payload.phone?.trim() ? { phone: payload.phone.trim() } : {}),
    });
    return mapUserFromApi(data);
  },

  logout(): Promise<void> {
    return performLogout();
  },
};
