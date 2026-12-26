import test from 'node:test';
import assert from 'node:assert/strict';
import { apiClient } from './api';
import {
  ADMIN_BOOKINGS_DEFAULT_PAGE_SIZE,
  ADMIN_BOOKINGS_MAX_PAGE_SIZE,
  bookingsService,
  buildBookingListParams,
  mapPaginatedBookings,
} from './bookingsService';
import { mockAdapter, paginateItems } from './mockAdapter';
import { resolvePageAfterDelete } from '../hooks/useAdminBookings';
import { BookingStatus } from '../types';
import type { ApiBooking, ApiPaginatedResponse } from '../types/api';

function makeApiBooking(id: number, overrides: Partial<ApiBooking> = {}): ApiBooking {
  return {
    id,
    reference_code: `NYC-${1000 + id}`,
    full_name: `Driver ${id}`,
    phone_number: '(212) 555-0100',
    vehicle_make: 'Honda',
    vehicle_model: 'Civic',
    vehicle_year: 2021,
    requested_service: 1,
    requested_service_name: 'Oil Change',
    problem_description: 'Regular maintenance oil and filter change.',
    service_address: '100 Broadway, NY',
    zip_code: '10005',
    preferred_date: '2026-12-28',
    preferred_time: '10:00',
    status: 'PENDING',
    created_at: `2026-12-20T12:${String(id % 60).padStart(2, '0')}:00Z`,
    updated_at: `2026-12-20T12:${String(id % 60).padStart(2, '0')}:00Z`,
    ...overrides,
  };
}

test('buildBookingListParams forwards filters, trims search, and clamps page/page_size', () => {
  assert.deepEqual(buildBookingListParams({}), {
    page: 1,
    page_size: ADMIN_BOOKINGS_DEFAULT_PAGE_SIZE,
  });

  assert.deepEqual(
    buildBookingListParams({
      status: 'ALL',
      search: '   ',
      preferredDate: '  ',
      page: 0,
      pageSize: 999,
    }),
    {
      page: 1,
      page_size: ADMIN_BOOKINGS_MAX_PAGE_SIZE,
    }
  );

  assert.deepEqual(
    buildBookingListParams({
      status: BookingStatus.PENDING,
      search: '  Civic  ',
      preferredDate: ' 2026-12-28 ',
      page: 3,
      pageSize: 25,
    }),
    {
      page: 3,
      page_size: 25,
      status: 'PENDING',
      search: 'Civic',
      preferred_date: '2026-12-28',
    }
  );
});

test('mapPaginatedBookings maps only results and computes accurate metadata', () => {
  const dto: ApiPaginatedResponse<ApiBooking> = {
    count: 45,
    next: 'https://api.example.com/api/bookings/?page=3',
    previous: 'https://api.example.com/api/bookings/?page=1',
    results: [makeApiBooking(1), makeApiBooking(2)],
  };

  const mapped = mapPaginatedBookings(dto, 2, 20);
  assert.equal(mapped.count, 45);
  assert.equal(mapped.page, 2);
  assert.equal(mapped.pageSize, 20);
  assert.equal(mapped.totalPages, 3);
  assert.equal(mapped.hasNext, true);
  assert.equal(mapped.hasPrevious, true);
  assert.equal(mapped.results.length, 2);
  assert.equal(mapped.results[0].id, '1');
  assert.equal(mapped.results[0].referenceCode, 'NYC-1001');
  assert.equal(mapped.results[0].preferredTime, '10:00 AM');
});

test('bookingsService.listAll fetches multiple pages via params, ignores raw next URL, and deduplicates', async () => {
  const originalGet = apiClient.get;
  const calls: Array<{ url: string; params: Record<string, unknown> | undefined }> = [];

  (apiClient as unknown as { get: typeof apiClient.get }).get = (async (
    url: string,
    config?: { params?: Record<string, unknown> }
  ) => {
    calls.push({ url, params: config?.params });
    const page = Number(config?.params?.page ?? 1);
    if (page === 1) {
      return {
        data: {
          count: 150,
          next: 'http://wrong-host.invalid/api/bookings/?page=2',
          previous: null,
          results: [makeApiBooking(101), makeApiBooking(102)],
        },
      };
    }
    return {
      data: {
        count: 150,
        next: null,
        previous: 'http://wrong-host.invalid/api/bookings/?page=1',
        // Intentional duplicate id=102 to verify deduplication.
        results: [makeApiBooking(102), makeApiBooking(103)],
      },
    };
  }) as typeof apiClient.get;

  try {
    const items = await bookingsService.listAll({ status: BookingStatus.CONFIRMED });
    assert.deepEqual(
      items.map((item) => item.id),
      ['101', '102', '103']
    );
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, '/bookings/');
    assert.deepEqual(calls[0].params, {
      page: 1,
      page_size: ADMIN_BOOKINGS_MAX_PAGE_SIZE,
      status: 'CONFIRMED',
    });
    assert.equal(calls[1].url, '/bookings/');
    assert.deepEqual(calls[1].params, {
      page: 2,
      page_size: ADMIN_BOOKINGS_MAX_PAGE_SIZE,
      status: 'CONFIRMED',
    });
  } finally {
    (apiClient as unknown as { get: typeof apiClient.get }).get = originalGet;
  }
});

test('paginateItems handles empty lists, multi-page slices, and caps page size', () => {
  const empty = paginateItems([], 1, 20, 100);
  assert.deepEqual(empty, {
    count: 0,
    page: 1,
    pageSize: 20,
    totalPages: 1,
    hasNext: false,
    hasPrevious: false,
    results: [],
  });

  const numbers = Array.from({ length: 25 }, (_, i) => i + 1);
  const page1 = paginateItems(numbers, 1, 10, 100);
  assert.equal(page1.count, 25);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.hasNext, true);
  assert.equal(page1.hasPrevious, false);
  assert.equal(page1.results.length, 10);
  assert.deepEqual(page1.results, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

  const page3 = paginateItems(numbers, 3, 10, 100);
  assert.equal(page3.hasNext, false);
  assert.equal(page3.hasPrevious, true);
  assert.deepEqual(page3.results, [21, 22, 23, 24, 25]);

  const capped = paginateItems(numbers, 1, 500, 100);
  assert.equal(capped.pageSize, 100);
});

test('mockAdapter paginates accurately and getBooking searches the complete dataset', async () => {
  const storage = new Map<string, string>();
  const originalWindow = (globalThis as { window?: unknown }).window;

  const seeded = Array.from({ length: 25 }, (_, idx) => {
    const idNum = idx + 1;
    return {
      id: `bk-${idNum}`,
      referenceCode: `NYC-${1000 + idNum}`,
      fullName: `Mock Driver ${idNum}`,
      phoneNumber: '(212) 555-0100',
      vehicleMake: 'Toyota',
      vehicleModel: 'Camry',
      vehicleYear: 2020,
      requestedServiceId: 'srv-oil',
      requestedServiceName: 'Oil Change',
      problemDescription: 'Routine oil change.',
      serviceAddress: '100 Main St',
      zipCode: '10001',
      preferredDate: '2026-12-28',
      preferredTime: '10:00 AM',
      status: idx < 5 ? BookingStatus.CONFIRMED : BookingStatus.PENDING,
      adminNotes: '',
      createdAt: `2026-12-20T12:${String(idNum).padStart(2, '0')}:00.000Z`,
      updatedAt: `2026-12-20T12:${String(idNum).padStart(2, '0')}:00.000Z`,
    };
  });
  storage.set('fixngo_mock_bookings_v1', JSON.stringify(seeded));

  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    },
  };

  try {
    const page1 = await mockAdapter.listBookings({ page: 1, pageSize: 20 });
    assert.equal(page1.count, 25);
    assert.equal(page1.totalPages, 2);
    assert.equal(page1.hasNext, true);
    assert.equal(page1.hasPrevious, false);
    assert.equal(page1.results.length, 20);
    // Oldest record bk-1 must be on page 2, not page 1.
    assert.equal(
      page1.results.some((b) => b.id === 'bk-1'),
      false
    );

    const page2 = await mockAdapter.listBookings({ page: 2, pageSize: 20 });
    assert.equal(page2.count, 25);
    assert.equal(page2.hasNext, false);
    assert.equal(page2.hasPrevious, true);
    assert.equal(page2.results.length, 5);
    assert.equal(
      page2.results.some((b) => b.id === 'bk-1'),
      true
    );

    const filtered = await mockAdapter.listBookings({
      status: BookingStatus.CONFIRMED,
      page: 1,
      pageSize: 2,
    });
    assert.equal(filtered.count, 5);
    assert.equal(filtered.totalPages, 3);
    assert.equal(filtered.results.length, 2);

    // getBooking must locate bk-1 even though it is on page 2.
    const found = await mockAdapter.getBooking('bk-1');
    assert.ok(found);
    assert.equal(found.referenceCode, 'NYC-1001');
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('resolvePageAfterDelete steps back only when removing the last item on a page > 1', () => {
  assert.equal(resolvePageAfterDelete(3, 1), 2);
  assert.equal(resolvePageAfterDelete(2, 0), 1);
  assert.equal(resolvePageAfterDelete(1, 1), 1);
  assert.equal(resolvePageAfterDelete(2, 5), 2);
});

test('buildBookingListParams forwards inclusive date-range filters and trims values', () => {
  assert.deepEqual(
    buildBookingListParams({
      preferredDateAfter: ' 2026-12-01 ',
      preferredDateBefore: ' 2026-12-31 ',
      status: BookingStatus.CONFIRMED,
      page: 1,
      pageSize: 100,
    }),
    {
      page: 1,
      page_size: 100,
      status: 'CONFIRMED',
      preferred_date_after: '2026-12-01',
      preferred_date_before: '2026-12-31',
    }
  );
});

test('getCalendarMonthDateRange and filterBookings handle month boundaries inclusively', async () => {
  const { getCalendarMonthDateRange, filterBookings } = await import('../utils/dashboardStats');

  assert.deepEqual(getCalendarMonthDateRange(2024, 1), {
    startIso: '2024-02-01',
    endIso: '2024-02-29',
  });
  assert.deepEqual(getCalendarMonthDateRange(2026, 1), {
    startIso: '2026-02-01',
    endIso: '2026-02-28',
  });
  assert.deepEqual(getCalendarMonthDateRange(2026, 11), {
    startIso: '2026-12-01',
    endIso: '2026-12-31',
  });

  const sample = ['2026-11-30', '2026-12-01', '2026-12-15', '2026-12-31', '2027-01-01'].map(
    (preferredDate, i) => ({
      id: `d-${i}`,
      referenceCode: `NYC-${1000 + i}`,
      fullName: 'Calendar Driver',
      phoneNumber: '(212) 555-0100',
      vehicleMake: 'Honda',
      vehicleModel: 'Civic',
      vehicleYear: 2021,
      requestedServiceId: 'srv-oil',
      requestedServiceName: 'Oil Change',
      problemDescription: 'Oil change.',
      serviceAddress: '100 Main St',
      zipCode: '10001',
      preferredDate,
      preferredTime: '10:00 AM',
      status: i === 2 ? BookingStatus.CONFIRMED : BookingStatus.PENDING,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    })
  );

  const decOnly = filterBookings(sample, {
    preferredDateAfter: '2026-12-01',
    preferredDateBefore: '2026-12-31',
  });
  assert.deepEqual(
    decOnly.map((b) => b.preferredDate),
    ['2026-12-01', '2026-12-15', '2026-12-31']
  );

  const combined = filterBookings(sample, {
    preferredDateAfter: '2026-12-01',
    preferredDateBefore: '2026-12-31',
    status: BookingStatus.CONFIRMED,
  });
  assert.deepEqual(
    combined.map((b) => b.preferredDate),
    ['2026-12-15']
  );
});

test('mockAdapter enforces date-range validation, 404 out-of-range parity, empty-list safety, and cancellation', async () => {
  const { isRequestCanceled, normalizeApiError } = await import('./api');
  const storage = new Map<string, string>();
  const originalWindow = (globalThis as { window?: unknown }).window;

  const seeded = ['2026-12-01', '2026-12-15', '2026-12-31', '2027-01-05'].map(
    (preferredDate, i) => ({
      id: `p-${i + 1}`,
      referenceCode: `NYC-${2000 + i}`,
      fullName: `Driver ${i + 1}`,
      phoneNumber: '(212) 555-0100',
      vehicleMake: 'Toyota',
      vehicleModel: 'RAV4',
      vehicleYear: 2022,
      requestedServiceId: 'srv-oil',
      requestedServiceName: 'Oil Change',
      problemDescription: 'Service check.',
      serviceAddress: '200 Main St',
      zipCode: '10002',
      preferredDate,
      preferredTime: '09:00 AM',
      status: BookingStatus.PENDING,
      adminNotes: '',
      createdAt: `2026-12-20T10:0${i}:00.000Z`,
      updatedAt: `2026-12-20T10:0${i}:00.000Z`,
    })
  );
  storage.set('fixngo_mock_bookings_v1', JSON.stringify(seeded));

  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    },
  };

  try {
    const ranged = await mockAdapter.listBookings({
      preferredDateAfter: '2026-12-01',
      preferredDateBefore: '2026-12-31',
    });
    assert.equal(ranged.count, 3);

    // Out-of-range page when count > 0 throws 404 matching DRF.
    await assert.rejects(
      () => mockAdapter.listBookings({ page: 5, pageSize: 2 }),
      (err: unknown) => {
        const normalized = normalizeApiError(err);
        assert.equal(normalized.status, 404);
        assert.match(normalized.message, /invalid page/i);
        return true;
      }
    );

    // Invalid date format and inverted range throw 400 matching DRF.
    await assert.rejects(
      () => mockAdapter.listBookings({ preferredDateAfter: '2026-02-30' }),
      (err: unknown) => normalizeApiError(err).status === 400
    );
    await assert.rejects(
      () =>
        mockAdapter.listBookings({
          preferredDateAfter: '2026-12-31',
          preferredDateBefore: '2026-12-01',
        }),
      (err: unknown) => normalizeApiError(err).status === 400
    );

    // Empty dataset preserves non-throwing empty page response.
    storage.set('fixngo_mock_bookings_v1', JSON.stringify([]));
    const empty = await mockAdapter.listBookings({ page: 1, pageSize: 10 });
    assert.equal(empty.count, 0);
    assert.deepEqual(empty.results, []);

    // Aborted signal cancels cleanly without surfacing an API failure.
    const controller = new AbortController();
    const pending = mockAdapter.listBookings({ page: 1 }, { signal: controller.signal });
    controller.abort();
    await assert.rejects(pending, (err: unknown) => isRequestCanceled(err));
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('isInvalidPagePaginationError only matches DRF invalid-page 404s on page > 1', async () => {
  const { AxiosError, AxiosHeaders } = await import('axios');
  const { isInvalidPagePaginationError } = await import('./bookingsService');

  const makeErr = (status: number, data: Record<string, unknown>) => {
    const config = { headers: new AxiosHeaders(), url: '/bookings/', method: 'get' as const };
    return new AxiosError(`HTTP ${status}`, undefined, config, undefined, {
      status,
      statusText: String(status),
      headers: {},
      config,
      data,
    });
  };

  assert.equal(isInvalidPagePaginationError(makeErr(404, { detail: 'Invalid page.' }), 2), true);
  assert.equal(isInvalidPagePaginationError(makeErr(404, { detail: 'Invalid page.' }), 1), false);
  assert.equal(isInvalidPagePaginationError(makeErr(404, { detail: 'Not found.' }), 3), false);
  assert.equal(isInvalidPagePaginationError(makeErr(500, { detail: 'Invalid page.' }), 2), false);
  assert.equal(isInvalidPagePaginationError(new Error('Network down'), 2), false);
});

test('bookingsService.listAll stops immediately when AbortSignal fires mid-pagination', async () => {
  const { isRequestCanceled } = await import('./api');
  const originalGet = apiClient.get;
  const controller = new AbortController();
  let callCount = 0;

  (apiClient as unknown as { get: typeof apiClient.get }).get = (async () => {
    callCount += 1;
    controller.abort();
    return {
      data: {
        count: 200,
        next: 'https://api.example.com/api/bookings/?page=2',
        previous: null,
        results: [makeApiBooking(1)],
      },
    };
  }) as typeof apiClient.get;

  try {
    await assert.rejects(
      () =>
        bookingsService.listAll(
          { preferredDateAfter: '2026-12-01', preferredDateBefore: '2026-12-31' },
          { signal: controller.signal }
        ),
      (err: unknown) => isRequestCanceled(err)
    );
    assert.equal(callCount, 1);
  } finally {
    (apiClient as unknown as { get: typeof apiClient.get }).get = originalGet;
  }
});

test('canNavigatePage blocks page navigation while loading, search debounce is pending, or at boundaries', async () => {
  const { canNavigatePage } = await import('../hooks/useAdminBookings');

  assert.equal(
    canNavigatePage({ isLoading: false, isSearchPending: false, hasTarget: true }),
    true
  );
  assert.equal(
    canNavigatePage({ isLoading: true, isSearchPending: false, hasTarget: true }),
    false
  );
  assert.equal(
    canNavigatePage({ isLoading: false, isSearchPending: true, hasTarget: true }),
    false
  );
  assert.equal(
    canNavigatePage({ isLoading: false, isSearchPending: false, hasTarget: false }),
    false
  );
});

