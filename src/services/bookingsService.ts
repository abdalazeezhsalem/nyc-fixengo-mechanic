import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import {
  mapBookingFromApi,
  mapBookingPatchToApi,
  mapBookingToCreatePayload,
  mapStatsFromApi,
  toNumericId,
} from './mappers';
import { mockAdapter } from './mockAdapter';
import type {
  BookingFilters,
  BookingPayload,
  BookingRecord,
  BookingUpdatePatch,
  DashboardStats,
} from '../types';
import type { ApiBooking, ApiStats } from '../types/api';

export const bookingsService = {
  async list(filters: BookingFilters = {}): Promise<BookingRecord[]> {
    if (USE_MOCK_API) {
      return mockAdapter.listBookings(filters);
    }

    const params: Record<string, string> = {};
    if (filters.status && filters.status !== 'ALL') {
      params.status = filters.status;
    }
    if (filters.search?.trim()) {
      params.search = filters.search.trim();
    }
    if (filters.preferredDate?.trim()) {
      params.preferred_date = filters.preferredDate.trim();
    }

    const { data } = await apiClient.get<ApiBooking[]>(API_ENDPOINTS.bookings, { params });
    return data.map(mapBookingFromApi);
  },

  async get(id: string): Promise<BookingRecord> {
    if (USE_MOCK_API) {
      const list = await mockAdapter.listBookings({});
      const found = list.find((b) => b.id === id);
      if (!found) {
        throw new Error('Booking record not found.');
      }
      return found;
    }

    const numericId = toNumericId(id);
    const { data } = await apiClient.get<ApiBooking>(
      API_ENDPOINTS.bookingDetail(String(numericId))
    );
    return mapBookingFromApi(data);
  },

  async stats(): Promise<DashboardStats> {
    if (USE_MOCK_API) {
      return mockAdapter.getBookingStats();
    }
    const { data } = await apiClient.get<ApiStats>(API_ENDPOINTS.bookingStats);
    return mapStatsFromApi(data);
  },

  async listMyBookings(): Promise<BookingRecord[]> {
    if (USE_MOCK_API) {
      throw new Error('Customer booking history requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
    const { data } = await apiClient.get<ApiBooking[]>(API_ENDPOINTS.myBookings);
    return data.map(mapBookingFromApi);
  },

  async create(payload: BookingPayload): Promise<BookingRecord> {
    if (USE_MOCK_API) {
      return mockAdapter.createBooking(payload);
    }
    const body = mapBookingToCreatePayload(payload);
    const { data } = await apiClient.post<ApiBooking>(API_ENDPOINTS.bookings, body);
    return mapBookingFromApi(data);
  },

  async update(id: string, patch: BookingUpdatePatch): Promise<BookingRecord> {
    if (USE_MOCK_API) {
      return mockAdapter.updateBooking(id, patch);
    }
    const numericId = toNumericId(id);
    const body = mapBookingPatchToApi(patch);
    const { data } = await apiClient.patch<ApiBooking>(
      API_ENDPOINTS.bookingDetail(String(numericId)),
      body
    );
    return mapBookingFromApi(data);
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK_API) {
      return mockAdapter.deleteBooking(id);
    }
    const numericId = toNumericId(id);
    await apiClient.delete(API_ENDPOINTS.bookingDetail(String(numericId)));
  },
};
