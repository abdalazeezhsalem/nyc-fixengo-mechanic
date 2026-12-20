export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || 'http://127.0.0.1:8000/api';

/**
 * Controls whether the Axios service layer routes calls through the local
 * mock API adapter or sends real HTTP requests to the Django REST backend.
 * Defaults to true until VITE_USE_MOCK_API="false" is set in .env.
 */
export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API !== 'false';

export const API_ENDPOINTS = {
  authToken: '/auth/token/',
  authRefresh: '/auth/token/refresh/',
  bookings: '/bookings/',
  bookingDetail: (id: string) => `/bookings/${id}/`,
  bookingStats: '/bookings/stats/',
  services: '/services/',
  serviceDetail: (id: string) => `/services/${id}/`,
  customers: '/customers/',
  customerDetail: (id: string) => `/customers/${id}/`,
  settings: '/settings/',
  testimonials: '/testimonials/',
} as const;
