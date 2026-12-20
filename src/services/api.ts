import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from './config';
import type { ApiErrorShape } from '../types';

const ACCESS_TOKEN_STORAGE_KEY = 'nyc_mm_jwt_access';

/**
 * Centralized Axios HTTP client configured for the standalone Django REST Framework API.
 * Includes a request interceptor prepared to attach Simple JWT Bearer tokens once
 * backend authentication is connected.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  try {
    const token = window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore storage access errors
  }
  return config;
});

export function normalizeApiError(error: unknown): ApiErrorShape {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<Record<string, unknown>>;
    const status = axiosErr.response?.status;
    const data = axiosErr.response?.data;

    if (data && typeof data === 'object') {
      const detail = typeof data.detail === 'string' ? data.detail : undefined;
      const fieldErrors: Record<string, string> = {};
      for (const [key, value] of Object.entries(data)) {
        if (key === 'detail') continue;
        if (Array.isArray(value) && typeof value[0] === 'string') {
          fieldErrors[key] = value[0];
        } else if (typeof value === 'string') {
          fieldErrors[key] = value;
        }
      }
      return {
        message:
          detail ||
          Object.values(fieldErrors)[0] ||
          `Request failed (${status ?? 'network error'}).`,
        status,
        fieldErrors: Object.keys(fieldErrors).length ? fieldErrors : undefined,
      };
    }

    if (axiosErr.code === 'ECONNABORTED') {
      return { message: 'The request timed out. Please try again.' };
    }

    return {
      message:
        'Unable to reach the Django API server. Check VITE_API_BASE_URL or CORS settings.',
      status,
    };
  }

  if (error instanceof Error) {
    return { message: error.message };
  }

  return { message: 'An unexpected error occurred.' };
}
