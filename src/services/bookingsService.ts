import { apiClient, normalizeApiError } from './api';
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
  PaginatedResult,
} from '../types';
import type { ApiBooking, ApiPaginatedResponse, ApiStats } from '../types/api';

export const ADMIN_BOOKINGS_DEFAULT_PAGE_SIZE = 20;
export const ADMIN_BOOKINGS_MAX_PAGE_SIZE = 100;
export const CUSTOMER_BOOKINGS_DEFAULT_PAGE_SIZE = 10;
export const CUSTOMER_BOOKINGS_MAX_PAGE_SIZE = 50;

const MAX_FETCH_ALL_PAGES = 500;

export interface BookingRequestOptions {
  signal?: AbortSignal;
}

export interface BookingCreateOptions {
  idempotencyKey?: string;
}

export function generateIdempotencyKey(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `bk-${timestamp}-${randomPart}`;
}

function normalizePositiveInt(value: number | undefined, fallback: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(1, Math.floor(value)));
}

export function isInvalidPagePaginationError(
  error: unknown,
  requestedPage: number
): boolean {
  if (requestedPage <= 1) return false;
  const normalized = normalizeApiError(error);
  if (normalized.status !== 404) return false;
  return /invalid page/i.test(normalized.message);
}

export function buildBookingListParams(
  filters: BookingFilters = {}
): Record<string, string | number> {
  const page = normalizePositiveInt(filters.page, 1, Number.MAX_SAFE_INTEGER);
  const pageSize = normalizePositiveInt(
    filters.pageSize,
    ADMIN_BOOKINGS_DEFAULT_PAGE_SIZE,
    ADMIN_BOOKINGS_MAX_PAGE_SIZE
  );

  const params: Record<string, string | number> = {
    page,
    page_size: pageSize,
  };

  if (filters.status && filters.status !== 'ALL') {
    params.status = filters.status;
  }
  if (filters.search?.trim()) {
    params.search = filters.search.trim();
  }
  if (filters.preferredDate?.trim()) {
    params.preferred_date = filters.preferredDate.trim();
  }
  if (filters.preferredDateAfter?.trim()) {
    params.preferred_date_after = filters.preferredDateAfter.trim();
  }
  if (filters.preferredDateBefore?.trim()) {
    params.preferred_date_before = filters.preferredDateBefore.trim();
  }

  return params;
}

export function mapPaginatedBookings(
  dto: ApiPaginatedResponse<ApiBooking>,
  page: number,
  pageSize: number
): PaginatedResult<BookingRecord> {
  const count = Math.max(0, dto.count);
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  return {
    count,
    page,
    pageSize,
    totalPages,
    hasNext: Boolean(dto.next),
    hasPrevious: Boolean(dto.previous),
    results: dto.results.map(mapBookingFromApi),
  };
}

function createAbortError(): Error {
  const err = new Error('Request canceled.');
  err.name = 'AbortError';
  return err;
}

export const bookingsService = {
  async list(
    filters: BookingFilters = {},
    options?: BookingRequestOptions
  ): Promise<PaginatedResult<BookingRecord>> {
    const page = normalizePositiveInt(filters.page, 1, Number.MAX_SAFE_INTEGER);
    const pageSize = normalizePositiveInt(
      filters.pageSize,
      ADMIN_BOOKINGS_DEFAULT_PAGE_SIZE,
      ADMIN_BOOKINGS_MAX_PAGE_SIZE
    );

    if (USE_MOCK_API) {
      return mockAdapter.listBookings({ ...filters, page, pageSize }, options);
    }

    const params = buildBookingListParams({ ...filters, page, pageSize });
    const { data } = await apiClient.get<ApiPaginatedResponse<ApiBooking>>(
      API_ENDPOINTS.bookings,
      { params, signal: options?.signal }
    );
    return mapPaginatedBookings(data, page, pageSize);
  },

  async listAll(
    filters: Omit<BookingFilters, 'page' | 'pageSize'> = {},
    options?: BookingRequestOptions
  ): Promise<BookingRecord[]> {
    const collected: BookingRecord[] = [];
    const seenIds = new Set<string>();
    let page = 1;

    while (page <= MAX_FETCH_ALL_PAGES) {
      if (options?.signal?.aborted) {
        throw createAbortError();
      }

      const response = await bookingsService.list(
        {
          ...filters,
          page,
          pageSize: ADMIN_BOOKINGS_MAX_PAGE_SIZE,
        },
        options
      );

      for (const item of response.results) {
        if (!seenIds.has(item.id)) {
          seenIds.add(item.id);
          collected.push(item);
        }
      }

      if (
        !response.hasNext ||
        response.results.length === 0 ||
        page >= response.totalPages
      ) {
        break;
      }

      page += 1;
    }

    return collected;
  },

  async get(id: string): Promise<BookingRecord> {
    if (USE_MOCK_API) {
      const found = await mockAdapter.getBooking(id);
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

  async listMyBookings(
    page = 1,
    pageSize = CUSTOMER_BOOKINGS_DEFAULT_PAGE_SIZE,
    options?: BookingRequestOptions
  ): Promise<PaginatedResult<BookingRecord>> {
    if (USE_MOCK_API) {
      throw new Error('Customer booking history requires live Django API mode (VITE_USE_MOCK_API=false).');
    }

    const safePage = normalizePositiveInt(page, 1, Number.MAX_SAFE_INTEGER);
    const safePageSize = normalizePositiveInt(
      pageSize,
      CUSTOMER_BOOKINGS_DEFAULT_PAGE_SIZE,
      CUSTOMER_BOOKINGS_MAX_PAGE_SIZE
    );

    const { data } = await apiClient.get<ApiPaginatedResponse<ApiBooking>>(
      API_ENDPOINTS.myBookings,
      {
        params: {
          page: safePage,
          page_size: safePageSize,
        },
        signal: options?.signal,
      }
    );
    return mapPaginatedBookings(data, safePage, safePageSize);
  },

  async create(
    payload: BookingPayload,
    options?: BookingCreateOptions
  ): Promise<BookingRecord> {
    const idempotencyKey = options?.idempotencyKey?.trim() || generateIdempotencyKey();
    if (USE_MOCK_API) {
      return mockAdapter.createBooking(payload, { idempotencyKey });
    }
    const body = mapBookingToCreatePayload(payload);
    const { data } = await apiClient.post<ApiBooking>(API_ENDPOINTS.bookings, body, {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    });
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
