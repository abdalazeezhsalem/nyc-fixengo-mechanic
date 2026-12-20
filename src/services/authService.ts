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

  logout(): void {
    tokenStorage.clear();
  },
};
