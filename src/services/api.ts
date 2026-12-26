import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from './config';
import { mapApiFieldKey } from './mappers';
import { tokenStorage } from './tokenStorage';
import type { ApiErrorShape } from '../types';
import type { ApiTokenPair } from '../types/api';

let authFailureHandler: ((reason?: string) => void) | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAuthFailureHandler(handler: ((reason?: string) => void) | null): void {
  authFailureHandler = handler;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const AUTH_EXCLUDED_PATHS: string[] = [
  API_ENDPOINTS.authToken,
  '/auth/login/',
  API_ENDPOINTS.customerLogin,
  API_ENDPOINTS.authRegister,
  API_ENDPOINTS.authRefresh,
];

function isAuthExcludedRequest(url?: string): boolean {
  if (!url) return false;
  return AUTH_EXCLUDED_PATHS.some((path) => url.includes(path));
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.getAccess();
  if (token && config.headers && !isAuthExcludedRequest(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

async function refreshAccessToken(): Promise<string | null> {
  const currentRefresh = tokenStorage.getRefresh();
  if (!currentRefresh) return null;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const { data } = await refreshClient.post<ApiTokenPair>(API_ENDPOINTS.authRefresh, {
        refresh: currentRefresh,
      });
      if (!data?.access) {
        tokenStorage.clear();
        return null;
      }
      tokenStorage.setTokens({
        access: data.access,
        refresh: data.refresh ?? currentRefresh,
      });
      return data.access;
    } catch {
      tokenStorage.clear();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthExcludedRequest(originalRequest.url) &&
      !originalRequest.url?.includes(API_ENDPOINTS.authLogout)
    ) {
      originalRequest._retry = true;
      const hadAccess = Boolean(tokenStorage.getAccess());
      const hasRefresh = Boolean(tokenStorage.getRefresh());
      if (hasRefresh) {
        const newAccess = await refreshAccessToken();
        if (newAccess) {
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          }
          return apiClient(originalRequest);
        }
      }
      if (hasRefresh || hadAccess) {
        tokenStorage.clear();
        authFailureHandler?.('Your session has expired. Please sign in again.');
      }
    }

    return Promise.reject(error);
  }
);

function extractFirstMessage(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value;
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) return value[0];
  return undefined;
}

export function isRequestCanceled(error: unknown): boolean {
  if (axios.isCancel(error)) return true;
  if (axios.isAxiosError(error) && error.code === 'ERR_CANCELED') return true;
  if (error instanceof Error && error.name === 'AbortError') return true;
  return false;
}

export function normalizeApiError(error: unknown): ApiErrorShape {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<unknown>;
    const status = axiosErr.response?.status;
    const data = axiosErr.response?.data;

    // Timeout or network failure (no HTTP response received)
    if (!axiosErr.response) {
      if (axiosErr.code === 'ECONNABORTED') {
        return { message: 'The request timed out. Please try again.' };
      }
      return {
        message: 'Network error. Unable to reach the server—please check your connection and try again.',
      };
    }

    if (status === 429) {
      return {
        message: 'Too many attempts, please try again shortly.',
        status,
      };
    }

    if (status === 401) {
      const detail =
        data && typeof data === 'object' && !Array.isArray(data)
          ? extractFirstMessage((data as Record<string, unknown>).detail)
          : undefined;
      return {
        message: detail || 'Authentication required. Please sign in and try again.',
        status,
      };
    }

    if (status === 403) {
      const detail =
        data && typeof data === 'object' && !Array.isArray(data)
          ? extractFirstMessage((data as Record<string, unknown>).detail)
          : undefined;
      return {
        message: detail || 'You do not have permission to perform this action.',
        status,
      };
    }

    if (status !== undefined && status >= 500) {
      return {
        message: `Server error (${status})`,
        status,
      };
    }

    // Non-JSON error body on HTTP 4xx
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      return {
        message: `Server error (${status ?? 'unknown'})`,
        status,
      };
    }

    const record = data as Record<string, unknown>;
    const detail = extractFirstMessage(record.detail);
    const nonField = extractFirstMessage(record.non_field_errors);
    const fieldErrors: Record<string, string> = {};

    for (const [key, value] of Object.entries(record)) {
      if (key === 'detail' || key === 'non_field_errors' || key === 'code' || key === 'messages') {
        continue;
      }
      const msg = extractFirstMessage(value);
      if (msg) {
        fieldErrors[mapApiFieldKey(key)] = msg;
      }
    }

    return {
      message:
        detail ||
        nonField ||
        Object.values(fieldErrors)[0] ||
        `Request failed (${status ?? 'unknown'}).`,
      status,
      fieldErrors: Object.keys(fieldErrors).length ? fieldErrors : undefined,
    };
  }

  if (error instanceof Error) {
    return { message: error.message };
  }

  return { message: 'An unexpected error occurred.' };
}
