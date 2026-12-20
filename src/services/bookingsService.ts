import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import { mockAdapter } from './mockAdapter';
import type {
  BookingFilters,
  BookingPayload,
  BookingRecord,
  DashboardStats,
} from '../types';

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
    if (filters.preferredDate) {
      params.preferred_date = filters.preferredDate;
    }
    const { data } = await apiClient.get<BookingRecord[]>(API_ENDPOINTS.bookings, { params });
    return data;
  },

  async stats(): Promise<DashboardStats> {
    if (USE_MOCK_API) {
      return mockAdapter.getBookingStats();
    }
    const { data } = await apiClient.get<DashboardStats>(API_ENDPOINTS.bookingStats);
    return data;
  },

  async create(payload: BookingPayload): Promise<BookingRecord> {
    if (USE_MOCK_API) {
      return mockAdapter.createBooking(payload);
    }
    const { data } = await apiClient.post<BookingRecord>(API_ENDPOINTS.bookings, {
      full_name: payload.fullName,
      phone_number: payload.phoneNumber,
      vehicle_make: payload.vehicleMake,
      vehicle_model: payload.vehicleModel,
      vehicle_year: Number(payload.vehicleYear),
      requested_service: payload.requestedServiceId,
      problem_description: payload.problemDescription,
      service_address: payload.serviceAddress,
      zip_code: payload.zipCode,
      preferred_date: payload.preferredDate,
      preferred_time: payload.preferredTime,
    });
    return data;
  },

  async update(
    id: string,
    patch: Partial<Pick<BookingRecord, 'status' | 'adminNotes' | 'preferredDate' | 'preferredTime'>>
  ): Promise<BookingRecord> {
    if (USE_MOCK_API) {
      return mockAdapter.updateBooking(id, patch);
    }
    const { data } = await apiClient.patch<BookingRecord>(
      API_ENDPOINTS.bookingDetail(id),
      {
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.adminNotes !== undefined ? { admin_notes: patch.adminNotes } : {}),
        ...(patch.preferredDate ? { preferred_date: patch.preferredDate } : {}),
        ...(patch.preferredTime ? { preferred_time: patch.preferredTime } : {}),
      }
    );
    return data;
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK_API) {
      return mockAdapter.deleteBooking(id);
    }
    await apiClient.delete(API_ENDPOINTS.bookingDetail(id));
  },
};
