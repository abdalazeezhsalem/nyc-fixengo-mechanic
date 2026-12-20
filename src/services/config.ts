export const API_BASE_URL =
  (typeof import.meta.env === 'object' && import.meta.env !== null
    ? import.meta.env.VITE_API_BASE_URL
    : undefined
  )?.replace(/\/+$/, '') || 'http://127.0.0.1:8000/api';

/**
 * Controls whether the Axios service layer routes calls through the local
 * mock API adapter or sends real HTTP requests to the Django REST backend.
 * Set VITE_USE_MOCK_API="true" for mock preview mode, or "false" for live mode.
 */
export const USE_MOCK_API =
  typeof import.meta.env === 'object' && import.meta.env !== null
    ? import.meta.env.VITE_USE_MOCK_API === 'true'
    : false;

export const API_ENDPOINTS = {
  authToken: '/auth/token/',
  authRefresh: '/auth/token/refresh/',
  authRegister: '/auth/register/',
  customerLogin: '/auth/customer/login/',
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
} as const;
