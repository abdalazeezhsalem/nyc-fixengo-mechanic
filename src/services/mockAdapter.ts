import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { BookingStatus, getAllowedNextStatuses } from '../types';
import type {
  BookingFilters,
  BookingPayload,
  BookingRecord,
  BookingUpdatePatch,
  BoroughArea,
  BusinessSettings,
  CustomerSummary,
  DashboardStats,
  PaginatedResult,
  ServiceItem,
  ServicePayload,
  TestimonialItem,
} from '../types';
import {
  computeDashboardStats,
  deriveCustomersFromBookings,
  filterBookings,
} from '../utils/dashboardStats';
import { getLocalTodayIso } from '../utils/bookingValidation';

const STORAGE_KEYS = {
  bookings: 'fixngo_mock_bookings_v1',
  services: 'fixngo_mock_services_v1',
  settings: 'fixngo_mock_settings_v1',
  idempotency: 'fixngo_mock_booking_idempotency_v1',
} as const;

interface MockIdempotencyEntry {
  requestHash: string;
  bookingId: string;
}

function hashCanonicalString(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function computeMockBookingHash(payload: BookingPayload): string {
  const canonical = JSON.stringify({
    fullName: payload.fullName.trim(),
    phoneNumber: payload.phoneNumber.trim(),
    vehicleMake: payload.vehicleMake.trim(),
    vehicleModel: payload.vehicleModel.trim(),
    vehicleYear: Number(payload.vehicleYear),
    requestedServiceId: payload.requestedServiceId,
    problemDescription: payload.problemDescription.trim(),
    serviceAddress: payload.serviceAddress.trim(),
    zipCode: payload.zipCode.trim(),
    preferredDate: payload.preferredDate,
    preferredTime: payload.preferredTime,
  });
  return hashCanonicalString(canonical);
}

export const NYC_BOROUGH_AREAS: BoroughArea[] = [
  {
    id: 'manhattan',
    name: 'Manhattan',
    summary: 'Street-level, garage, and residential parking appointments across Uptown, Midtown, and Downtown.',
    neighborhoods: ['Harlem', 'Upper West Side', 'Midtown', 'Chelsea', 'Lower East Side', 'Financial District'],
    zipPrefixes: ['100', '101', '102'],
  },
  {
    id: 'brooklyn',
    name: 'Brooklyn',
    summary: 'Curbside, driveway, and lot service throughout North, Central, and South Brooklyn.',
    neighborhoods: ['Williamsburg', 'Park Slope', 'Crown Heights', 'Bay Ridge', 'Flatbush', 'DUMBO'],
    zipPrefixes: ['112'],
  },
  {
    id: 'queens',
    name: 'Queens',
    summary: 'Flexible mobile appointments spanning Astoria, Jackson Heights, Flushing, and Jamaica.',
    neighborhoods: ['Astoria', 'Long Island City', 'Forest Hills', 'Flushing', 'Woodside', 'Jamaica'],
    zipPrefixes: ['110', '111', '113', '114', '116'],
  },
  {
    id: 'bronx',
    name: 'Bronx',
    summary: 'Direct on-site repair and diagnostics from Riverdale and Fordham to Throggs Neck.',
    neighborhoods: ['Riverdale', 'Fordham', 'Mott Haven', 'Pelham Bay', 'Parkchester', 'Belmont'],
    zipPrefixes: ['104'],
  },
  {
    id: 'staten-island',
    name: 'Staten Island',
    summary: 'Scheduled driveway and parking lot maintenance across the North, Mid, and South Shore.',
    neighborhoods: ['St. George', 'New Dorp', 'Great Kills', 'Tottenville', 'Stapleton', 'Westerleigh'],
    zipPrefixes: ['103'],
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'srv-brakes',
    name: 'Brakes & Rotors',
    category: 'Brakes & Safety',
    shortDescription:
      'On-site brake pad and rotor service for diesel and gasoline vehicles—all makes and models.',
    estimatedDuration: '90–120 min',
    priceNote: 'Quote by vehicle',
    isActive: true,
    displayOrder: 1,
  },
  {
    id: 'srv-oil',
    name: 'Oil Change',
    category: 'Routine Maintenance',
    shortDescription:
      'Mobile oil and filter change performed at your home, office, or roadside parking spot.',
    estimatedDuration: '45 min',
    priceNote: 'Quote by oil spec',
    isActive: true,
    displayOrder: 2,
  },
  {
    id: 'srv-check-engine',
    name: 'Check Engine Light Repair',
    category: 'Diagnostics',
    shortDescription:
      'Diagnostic fault code scanning and targeted check engine light repair on location.',
    estimatedDuration: '60 min',
    priceNote: 'Quote after inspection',
    isActive: true,
    displayOrder: 3,
  },
  {
    id: 'srv-timing-chain',
    name: 'Timing Chain',
    category: 'Engine Repair',
    shortDescription:
      'Timing chain inspection and repair service for gasoline and diesel engines.',
    estimatedDuration: 'By inspection',
    priceNote: 'Quote after inspection',
    isActive: true,
    displayOrder: 4,
  },
  {
    id: 'srv-suspension',
    name: 'Suspension Repairs',
    category: 'Suspension & Steering',
    shortDescription:
      'On-location suspension diagnostics and component repairs to restore safe, smooth driving.',
    estimatedDuration: '90–150 min',
    priceNote: 'Quote by vehicle',
    isActive: true,
    displayOrder: 5,
  },
  {
    id: 'srv-other',
    name: 'Other Auto Repair Services',
    category: 'General Repair',
    shortDescription:
      'Additional mobile repairs and car care for diesel and gasoline vehicles across all 5 NYC boroughs.',
    estimatedDuration: 'By request',
    priceNote: 'Quote on request',
    isActive: true,
    displayOrder: 6,
  },
];

export const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'FixNGo',
  slogan: 'WE FIX IT. YOU DRIVE IT.',
  phoneDisplay: '646-823-0870',
  phoneHref: '6468230870',
  whatsappNumber: '16468230870',
  email: '',
  hoursDisplay: 'Flexible Scheduling — Call or Book Online',
  baseLocation: 'Mobile Dispatch — All 5 NYC Boroughs',
  dispatchNote:
    'Professional car care at your home, office, or on the road across Manhattan, Brooklyn, Queens, the Bronx, and Staten Island.',
  mechanicNamePlaceholder: 'FixNGo Mobile Technicians',
  mechanicBioPlaceholder:
    'Skilled, certified & experienced technicians serving both diesel and gasoline vehicles—all makes and models—across all five New York City boroughs.',
};

function addDaysIso(baseIso: string, offsetDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + offsetDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function computeNextReferenceCode(
  bookings: Pick<BookingRecord, 'referenceCode'>[]
): string {
  let maxNumber = 1000;
  for (const booking of bookings) {
    const match = /^NYC-(\d+)$/.exec(booking.referenceCode.trim());
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isInteger(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return `NYC-${maxNumber + 1}`;
}

function buildInitialSampleBookings(): BookingRecord[] {
  const today = getLocalTodayIso();
  return [
    {
      id: 'bk-sample-1001',
      referenceCode: 'NYC-1001',
      fullName: 'Morgan Avery (Sample)',
      phoneNumber: '(718) 555-0118',
      vehicleMake: 'Toyota',
      vehicleModel: 'Camry',
      vehicleYear: 2019,
      requestedServiceId: 'srv-brakes',
      requestedServiceName: 'Brakes & Rotors',
      problemDescription: 'Front pads making a light squeal while stopping in city traffic.',
      serviceAddress: '412 Atlantic Ave, Brooklyn',
      zipCode: '11217',
      preferredDate: today,
      preferredTime: '10:00 AM',
      status: BookingStatus.CONFIRMED,
      adminNotes: 'Sample development record for testing the Admin Dashboard UI.',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 10).toISOString(),
      isSampleRecord: true,
    },
    {
      id: 'bk-sample-1002',
      referenceCode: 'NYC-1002',
      fullName: 'Casey Jordan (Sample)',
      phoneNumber: '(212) 555-0164',
      vehicleMake: 'Honda',
      vehicleModel: 'CR-V',
      vehicleYear: 2021,
      requestedServiceId: 'srv-suspension',
      requestedServiceName: 'Suspension Repairs',
      problemDescription: 'Clunking sound over bumps near the front passenger wheel.',
      serviceAddress: '285 W 110th St, Manhattan',
      zipCode: '10026',
      preferredDate: today,
      preferredTime: '02:00 PM',
      status: BookingStatus.PENDING,
      adminNotes: 'Awaiting callback to confirm street parking side.',
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      isSampleRecord: true,
    },
    {
      id: 'bk-sample-1003',
      referenceCode: 'NYC-1003',
      fullName: 'Riley Parker (Sample)',
      phoneNumber: '(347) 555-0132',
      vehicleMake: 'Subaru',
      vehicleModel: 'Outback',
      vehicleYear: 2018,
      requestedServiceId: 'srv-check-engine',
      requestedServiceName: 'Check Engine Light Repair',
      problemDescription: 'Check engine light turned on yesterday with slightly rough idle.',
      serviceAddress: '31-40 Steinway St, Queens',
      zipCode: '11103',
      preferredDate: addDaysIso(today, 1),
      preferredTime: '09:00 AM',
      status: BookingStatus.ON_THE_WAY,
      adminNotes: 'Bring bi-directional scanner.',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 1800000).toISOString(),
      isSampleRecord: true,
    },
    {
      id: 'bk-sample-1004',
      referenceCode: 'NYC-1004',
      fullName: 'Quinn Navarro (Sample)',
      phoneNumber: '(917) 555-0185',
      vehicleMake: 'Ford',
      vehicleModel: 'Fusion',
      vehicleYear: 2017,
      requestedServiceId: 'srv-oil',
      requestedServiceName: 'Oil Change',
      problemDescription: 'Regular synthetic oil change requested before a weekend highway trip.',
      serviceAddress: '842 Grand Concourse, Bronx',
      zipCode: '10451',
      preferredDate: addDaysIso(today, 2),
      preferredTime: '11:30 AM',
      status: BookingStatus.PENDING,
      adminNotes: '',
      createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
      isSampleRecord: true,
    },
    {
      id: 'bk-sample-1005',
      referenceCode: 'NYC-1005',
      fullName: 'Morgan Avery (Sample)',
      phoneNumber: '(718) 555-0118',
      vehicleMake: 'Toyota',
      vehicleModel: 'Camry',
      vehicleYear: 2019,
      requestedServiceId: 'srv-oil',
      requestedServiceName: 'Oil Change',
      problemDescription: 'Routine oil and filter service in residential driveway.',
      serviceAddress: '412 Atlantic Ave, Brooklyn',
      zipCode: '11217',
      preferredDate: addDaysIso(today, -3),
      preferredTime: '01:00 PM',
      status: BookingStatus.COMPLETED,
      adminNotes: 'Completed 5W-30 full synthetic change and reset indicator.',
      createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      isSampleRecord: true,
    },
    {
      id: 'bk-sample-1006',
      referenceCode: 'NYC-1006',
      fullName: 'Jamie Patel (Sample)',
      phoneNumber: '(718) 555-0149',
      vehicleMake: 'Nissan',
      vehicleModel: 'Altima',
      vehicleYear: 2020,
      requestedServiceId: 'srv-other',
      requestedServiceName: 'Other Auto Repair Services',
      problemDescription: 'On-site inspection and general repair quote near New Dorp.',
      serviceAddress: '215 Hylan Blvd, Staten Island',
      zipCode: '10305',
      preferredDate: addDaysIso(today, -1),
      preferredTime: '03:00 PM',
      status: BookingStatus.IN_PROGRESS,
      adminNotes: 'Seller confirmed keys available.',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 7200000).toISOString(),
      isSampleRecord: true,
    },
  ];
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

function createAbortError(): Error {
  const err = new Error('Request canceled.');
  err.name = 'AbortError';
  return err;
}

function delay(ms = 220, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function createMockHttpError(
  status: number,
  data: Record<string, unknown>,
  url = '/bookings/'
): AxiosError {
  const config: InternalAxiosRequestConfig = {
    headers: new AxiosHeaders(),
    url,
    method: 'get',
  };
  const response: AxiosResponse = {
    status,
    statusText: String(status),
    headers: {},
    config,
    data,
  };
  return new AxiosError(`Request failed with status code ${status}`, undefined, config, undefined, response);
}

function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function validateBookingDateFilters(filters: BookingFilters): {
  preferredDate?: string;
  preferredDateAfter?: string;
  preferredDateBefore?: string;
} {
  const preferredDate = filters.preferredDate?.trim() || undefined;
  const preferredDateAfter = filters.preferredDateAfter?.trim() || undefined;
  const preferredDateBefore = filters.preferredDateBefore?.trim() || undefined;
  const fieldErrors: Record<string, string[]> = {};

  if (preferredDate && !isValidIsoDate(preferredDate)) {
    fieldErrors.preferred_date = ['Enter a valid date.'];
  }
  if (preferredDateAfter && !isValidIsoDate(preferredDateAfter)) {
    fieldErrors.preferred_date_after = ['Enter a valid date.'];
  }
  if (preferredDateBefore && !isValidIsoDate(preferredDateBefore)) {
    fieldErrors.preferred_date_before = ['Enter a valid date.'];
  }
  if (
    preferredDateAfter &&
    preferredDateBefore &&
    !fieldErrors.preferred_date_after &&
    !fieldErrors.preferred_date_before &&
    preferredDateAfter > preferredDateBefore
  ) {
    fieldErrors.preferred_date_after = [
      'preferred_date_after must be on or before preferred_date_before.',
    ];
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw createMockHttpError(400, fieldErrors, '/bookings/');
  }

  return { preferredDate, preferredDateAfter, preferredDateBefore };
}

function loadBookings(): BookingRecord[] {
  const existing = readStorage<BookingRecord[] | null>(STORAGE_KEYS.bookings, null);
  if (existing && Array.isArray(existing)) return existing.map((b) => ({ ...b }));
  const seeded = buildInitialSampleBookings();
  writeStorage(STORAGE_KEYS.bookings, seeded);
  return seeded;
}

function loadServices(): ServiceItem[] {
  const existing = readStorage<ServiceItem[] | null>(STORAGE_KEYS.services, null);
  if (existing && Array.isArray(existing)) return existing.map((s) => ({ ...s }));
  const cloned = DEFAULT_SERVICES.map((s) => ({ ...s }));
  writeStorage(STORAGE_KEYS.services, cloned);
  return cloned;
}

function loadSettings(): BusinessSettings {
  const existing = readStorage<BusinessSettings | null>(STORAGE_KEYS.settings, null);
  if (existing && typeof existing === 'object') return { ...existing };
  const cloned = { ...DEFAULT_SETTINGS };
  writeStorage(STORAGE_KEYS.settings, cloned);
  return cloned;
}

function compareBookingsNewestFirst(a: BookingRecord, b: BookingRecord): number {
  const dateCmp = b.createdAt.localeCompare(a.createdAt);
  if (dateCmp !== 0) return dateCmp;
  return b.id.localeCompare(a.id, undefined, { numeric: true });
}

export function paginateItems<T>(
  items: T[],
  requestedPage = 1,
  requestedPageSize = 20,
  maxPageSize = 100
): PaginatedResult<T> {
  const pageSize = Math.min(
    maxPageSize,
    Math.max(1, Math.floor(Number.isFinite(requestedPageSize) ? requestedPageSize : 20))
  );
  const page = Math.max(
    1,
    Math.floor(Number.isFinite(requestedPage) ? requestedPage : 1)
  );
  const count = items.length;
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const start = (page - 1) * pageSize;
  const results = items.slice(start, start + pageSize);

  return {
    count,
    page,
    pageSize,
    totalPages,
    hasNext: count > 0 && page < totalPages,
    hasPrevious: count > 0 && page > 1,
    results,
  };
}

export const mockAdapter = {
  async listBookings(
    filters: BookingFilters = {},
    options?: { signal?: AbortSignal }
  ): Promise<PaginatedResult<BookingRecord>> {
    await delay(240, options?.signal);
    const validatedDates = validateBookingDateFilters(filters);
    const all = [...loadBookings()].sort(compareBookingsNewestFirst);
    const filtered = filterBookings(all, {
      ...filters,
      ...validatedDates,
    });
    const paginated = paginateItems(filtered, filters.page ?? 1, filters.pageSize ?? 20, 100);
    if (paginated.count > 0 && paginated.page > paginated.totalPages) {
      throw createMockHttpError(404, { detail: 'Invalid page.' }, '/bookings/');
    }
    return paginated;
  },

  async getBooking(id: string): Promise<BookingRecord | null> {
    await delay(120);
    return loadBookings().find((b) => b.id === id) ?? null;
  },

  async getBookingStats(): Promise<DashboardStats> {
    await delay(140);
    return computeDashboardStats(loadBookings());
  },

  async createBooking(
    payload: BookingPayload,
    options?: { idempotencyKey?: string }
  ): Promise<BookingRecord> {
    await delay(360);
    const services = loadServices();
    const matchedService = services.find((s) => s.id === payload.requestedServiceId);
    if (!matchedService) {
      throw createMockHttpError(
        400,
        { requested_service: ['Invalid service selected.'] },
        '/bookings/'
      );
    }
    if (!matchedService.isActive) {
      throw createMockHttpError(
        400,
        { requested_service: ['The selected service is not currently active.'] },
        '/bookings/'
      );
    }

    const bookings = loadBookings();
    const idempotencyKey = options?.idempotencyKey?.trim();
    const idempotencyMap = idempotencyKey
      ? readStorage<Record<string, MockIdempotencyEntry>>(STORAGE_KEYS.idempotency, {})
      : null;
    const requestHash = idempotencyKey ? computeMockBookingHash(payload) : '';

    if (idempotencyKey && idempotencyMap && idempotencyMap[idempotencyKey]) {
      const existingEntry = idempotencyMap[idempotencyKey];
      if (existingEntry.requestHash !== requestHash) {
        throw createMockHttpError(
          409,
          { detail: 'Idempotency-Key was already used with a different booking request.' },
          '/bookings/'
        );
      }
      const existingBooking = bookings.find((b) => b.id === existingEntry.bookingId);
      if (existingBooking) {
        return existingBooking;
      }
    }

    const now = new Date().toISOString();
    const created: BookingRecord = {
      id: `bk-${Date.now()}`,
      referenceCode: computeNextReferenceCode(bookings),
      fullName: payload.fullName.trim(),
      phoneNumber: payload.phoneNumber.trim(),
      vehicleMake: payload.vehicleMake.trim(),
      vehicleModel: payload.vehicleModel.trim(),
      vehicleYear: Number(payload.vehicleYear),
      requestedServiceId: payload.requestedServiceId,
      requestedServiceName: matchedService.name,
      problemDescription: payload.problemDescription.trim(),
      serviceAddress: payload.serviceAddress.trim(),
      zipCode: payload.zipCode.trim(),
      preferredDate: payload.preferredDate,
      preferredTime: payload.preferredTime,
      status: BookingStatus.PENDING,
      adminNotes: '',
      createdAt: now,
      updatedAt: now,
    };
    const next = [created, ...bookings];
    writeStorage(STORAGE_KEYS.bookings, next);
    if (idempotencyKey && idempotencyMap) {
      idempotencyMap[idempotencyKey] = {
        requestHash,
        bookingId: created.id,
      };
      writeStorage(STORAGE_KEYS.idempotency, idempotencyMap);
    }
    return created;
  },

  async updateBooking(id: string, patch: BookingUpdatePatch): Promise<BookingRecord> {
    await delay(200);
    const bookings = loadBookings();
    const idx = bookings.findIndex((b) => b.id === id);
    if (idx === -1) {
      throw new Error('Booking record not found.');
    }
    const current = bookings[idx];
    if (patch.status !== undefined && patch.status !== current.status) {
      const allowed = getAllowedNextStatuses(current.status);
      if (!allowed.includes(patch.status)) {
        throw new Error(`Cannot change from ${current.status} to ${patch.status}.`);
      }
    }
    const updated: BookingRecord = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    bookings[idx] = updated;
    writeStorage(STORAGE_KEYS.bookings, bookings);
    return updated;
  },

  async deleteBooking(id: string): Promise<void> {
    await delay(180);
    const next = loadBookings().filter((b) => b.id !== id);
    writeStorage(STORAGE_KEYS.bookings, next);
  },

  async listServices(activeOnly = false): Promise<ServiceItem[]> {
    await delay(160);
    const list = [...loadServices()].sort(
      (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
    );
    return activeOnly ? list.filter((s) => s.isActive) : list;
  },

  async createService(payload: ServicePayload): Promise<ServiceItem> {
    await delay(220);
    const list = loadServices();
    const created: ServiceItem = {
      id: `srv-${Date.now()}`,
      name: payload.name.trim(),
      category: payload.category.trim(),
      shortDescription: payload.shortDescription.trim(),
      estimatedDuration: payload.estimatedDuration.trim(),
      priceNote: payload.priceNote.trim(),
      isActive: payload.isActive,
      displayOrder: payload.displayOrder ?? list.length + 1,
    };
    writeStorage(STORAGE_KEYS.services, [...list, created]);
    return created;
  },

  async updateService(id: string, patch: Partial<ServicePayload>): Promise<ServiceItem> {
    await delay(200);
    const list = loadServices();
    const idx = list.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Service not found.');
    const updated: ServiceItem = { ...list[idx], ...patch };
    list[idx] = updated;
    writeStorage(STORAGE_KEYS.services, list);
    return updated;
  },

  async deleteService(id: string): Promise<void> {
    await delay(180);
    const referencing = loadBookings().some((b) => b.requestedServiceId === id);
    if (referencing) {
      throw new Error(
        'Cannot delete this service because existing bookings reference it. Deactivate it instead.'
      );
    }
    writeStorage(
      STORAGE_KEYS.services,
      loadServices().filter((s) => s.id !== id)
    );
  },

  async listCustomers(): Promise<CustomerSummary[]> {
    await delay(200);
    return deriveCustomersFromBookings(loadBookings());
  },

  async getSettings(): Promise<BusinessSettings> {
    await delay(120);
    return loadSettings();
  },

  async updateSettings(patch: Partial<BusinessSettings>): Promise<BusinessSettings> {
    await delay(200);
    const updated: BusinessSettings = { ...loadSettings(), ...patch };
    writeStorage(STORAGE_KEYS.settings, updated);
    return updated;
  },

  async listTestimonials(): Promise<TestimonialItem[]> {
    await delay(120);
    // Intentionally empty: do not fabricate customer reviews or ratings.
    return [];
  },

  resetSampleData(): void {
    writeStorage(STORAGE_KEYS.bookings, buildInitialSampleBookings());
    writeStorage(
      STORAGE_KEYS.services,
      DEFAULT_SERVICES.map((s) => ({ ...s }))
    );
    writeStorage(STORAGE_KEYS.settings, { ...DEFAULT_SETTINGS });
    writeStorage(STORAGE_KEYS.idempotency, {});
  },
};
