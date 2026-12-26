export interface RuntimeEnv {
  PROD?: boolean;
  VITE_API_BASE_URL?: string;
  VITE_USE_MOCK_API?: string;
}

export interface ResolvedApiConfig {
  apiBaseUrl: string;
  useMockApi: boolean;
}

const DEV_DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000/api';

function isDisallowedProductionHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (
    normalized === 'localhost' ||
    normalized === '0.0.0.0' ||
    normalized === '::' ||
    normalized === '::1' ||
    normalized.endsWith('.localhost') ||
    normalized.endsWith('.local') ||
    normalized.endsWith('.test') ||
    normalized.endsWith('.example')
  ) {
    return true;
  }
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(normalized);
}

/**
 * Resolves and validates API configuration for the current build mode.
 * Development builds keep the localhost default and optional mock adapter;
 * production builds require an explicit HTTPS, non-local VITE_API_BASE_URL
 * and disallow VITE_USE_MOCK_API=true.
 */
export function resolveApiConfig(env?: RuntimeEnv | null): ResolvedApiConfig {
  const isProd = env?.PROD === true;
  const rawMockFlag = env?.VITE_USE_MOCK_API?.trim().toLowerCase();
  const useMockApi = rawMockFlag === 'true';

  if (isProd && useMockApi) {
    throw new Error(
      'Invalid production configuration: VITE_USE_MOCK_API must not be enabled in production builds.'
    );
  }

  const rawBaseUrl = env?.VITE_API_BASE_URL?.trim();

  if (!rawBaseUrl) {
    if (isProd) {
      throw new Error(
        'Invalid production configuration: VITE_API_BASE_URL must be explicitly set for production builds.'
      );
    }
    return {
      apiBaseUrl: DEV_DEFAULT_API_BASE_URL,
      useMockApi,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawBaseUrl);
  } catch {
    throw new Error(
      'Invalid API configuration: VITE_API_BASE_URL must be a valid absolute URL.'
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      'Invalid API configuration: VITE_API_BASE_URL must use http:// or https://.'
    );
  }

  if (parsed.username || parsed.password) {
    throw new Error(
      'Invalid API configuration: VITE_API_BASE_URL must not contain embedded credentials.'
    );
  }

  if (isProd) {
    if (parsed.protocol !== 'https:') {
      throw new Error(
        'Invalid production configuration: VITE_API_BASE_URL must use HTTPS in production builds.'
      );
    }
    if (isDisallowedProductionHost(parsed.hostname)) {
      throw new Error(
        'Invalid production configuration: VITE_API_BASE_URL must not point to localhost or a development-only host.'
      );
    }
  }

  return {
    apiBaseUrl: rawBaseUrl.replace(/\/+$/, ''),
    useMockApi,
  };
}

const resolvedConfig = resolveApiConfig(
  typeof import.meta.env === 'object' && import.meta.env !== null
    ? (import.meta.env as RuntimeEnv)
    : undefined
);

export const API_BASE_URL = resolvedConfig.apiBaseUrl;

/**
 * Controls whether the Axios service layer routes calls through the local
 * mock API adapter or sends real HTTP requests to the Django REST backend.
 * Set VITE_USE_MOCK_API="true" for local mock preview mode, or "false" for live mode.
 */
export const USE_MOCK_API = resolvedConfig.useMockApi;

export const GOOGLE_CLIENT_ID =
  typeof import.meta.env === 'object' && import.meta.env !== null
    ? String((import.meta.env as Record<string, unknown>).VITE_GOOGLE_CLIENT_ID ?? '').trim()
    : '';

export const FACEBOOK_APP_ID =
  typeof import.meta.env === 'object' && import.meta.env !== null
    ? String((import.meta.env as Record<string, unknown>).VITE_FACEBOOK_APP_ID ?? '').trim()
    : '';

export const API_ENDPOINTS = {
  authToken: '/auth/token/',
  authRefresh: '/auth/token/refresh/',
  authLogout: '/auth/logout/',
  authRegister: '/auth/register/',
  customerLogin: '/auth/customer/login/',
  authGoogle: '/auth/social/google/',
  authFacebook: '/auth/social/facebook/',
  authMe: '/auth/me/',
  services: '/services/',
  serviceDetail: (id: string) => `/services/${id}/`,
  bookings: '/bookings/',
  bookingDetail: (id: string) => `/bookings/${id}/`,
  bookingStats: '/bookings/stats/',
  myBookings: '/bookings/my-bookings/',
  customers: '/customers/',
  settings: '/settings/',
  testimonials: '/testimonials/',
  testimonialsManage: '/testimonials/manage/',
  testimonialDetail: (id: string) => `/testimonials/${id}/`,
  gallery: '/gallery/',
  galleryManage: '/gallery/manage/',
  galleryDetail: (id: string) => `/gallery/${id}/`,
} as const;
