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
  bookings: 'nyc_mm_mock_bookings_v2',
  services: 'nyc_mm_mock_services_v2',
  settings: 'nyc_mm_mock_settings_v2',
} as const;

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
    id: 'srv-diagnostics',
    name: 'Check Engine & OBD-II Diagnostics',
    category: 'Diagnostics',
    shortDescription: 'Scan fault codes, inspect live sensor data, and pinpoint electrical or drivability issues on-site.',
    estimatedDuration: '60 min',
    priceNote: 'Quote after intake',
    isActive: true,
    displayOrder: 1,
  },
  {
    id: 'srv-brakes',
    name: 'Brake Pad & Rotor Service',
    category: 'Brakes & Chassis',
    shortDescription: 'Front or rear brake pad replacement, rotor inspection/swap, caliper slide lubrication, and torque verification.',
    estimatedDuration: '90–120 min',
    priceNote: 'Quote by vehicle',
    isActive: true,
    displayOrder: 2,
  },
  {
    id: 'srv-battery',
    name: 'Battery & Alternator Replacement',
    category: 'Electrical',
    shortDescription: 'No-start testing, battery load check, charging system test, terminal cleaning, and replacement installation.',
    estimatedDuration: '45–60 min',
    priceNote: 'Quote by battery spec',
    isActive: true,
    displayOrder: 3,
  },
  {
    id: 'srv-oil',
    name: 'Oil & Filter Maintenance',
    category: 'Routine Maintenance',
    shortDescription: 'Manufacturer-spec oil drain and fill, oil filter swap, fluid level check, and service reminder reset.',
    estimatedDuration: '45 min',
    priceNote: 'Quote by oil type',
    isActive: true,
    displayOrder: 4,
  },
  {
    id: 'srv-starter',
    name: 'Starter & Ignition Repair',
    category: 'Electrical',
    shortDescription: 'Starter motor testing, ignition coil and spark plug replacement, and relay troubleshooting.',
    estimatedDuration: '60–120 min',
    priceNote: 'Quote after diagnosis',
    isActive: true,
    displayOrder: 5,
  },
  {
    id: 'srv-inspection',
    name: 'Pre-Purchase Vehicle Inspection',
    category: 'Inspections',
    shortDescription: 'On-location visual inspection, code scan, fluid check, and roadworthiness summary before buying a used car.',
    estimatedDuration: '60–75 min',
    priceNote: 'Flat quote on request',
    isActive: true,
    displayOrder: 6,
  },
  {
    id: 'srv-belts',
    name: 'Belts, Pulleys & Hoses',
    category: 'Engine Bay',
    shortDescription: 'Serpentine belt, tensioner, idler pulley, and accessible radiator or heater hose replacement.',
    estimatedDuration: '60–90 min',
    priceNote: 'Quote by engine layout',
    isActive: true,
    displayOrder: 7,
  },
  {
    id: 'srv-cooling',
    name: 'Cooling System Service',
    category: 'Engine Bay',
    shortDescription: 'Thermostat swaps, coolant leak pressure checks, reservoir replacement, and radiator fan diagnostics.',
    estimatedDuration: '60–120 min',
    priceNote: 'Quote after inspection',
    isActive: true,
    displayOrder: 8,
  },
];

export const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'NYC Mobile Mechanic',
  slogan: 'WE COME TO YOU.',
  phoneDisplay: '(212) 555-0199 [Placeholder]',
  phoneHref: '+12125550199',
  whatsappNumber: '12125550199',
  email: 'bookings@your-domain.example',
  hoursDisplay: 'Mon–Sat · 8:00 AM – 7:00 PM [Editable]',
  baseLocation: 'Brooklyn, NY (Mobile Dispatch)',
  dispatchNote:
    'Service availability depends on safe curbside or driveway access and local parking regulations.',
  mechanicNamePlaceholder: '[Mechanic Name — Editable in Settings]',
  mechanicBioPlaceholder:
    'Replace this profile text with your independent mechanic background, years of hands-on experience, specialty makes, and the types of mobile repairs you perform across New York City. No invented credentials or ratings are displayed here.',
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
      requestedServiceName: 'Brake Pad & Rotor Service',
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
      requestedServiceId: 'srv-battery',
      requestedServiceName: 'Battery & Alternator Replacement',
      problemDescription: 'Battery needed a jump start twice this week after sitting overnight.',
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
      requestedServiceId: 'srv-diagnostics',
      requestedServiceName: 'Check Engine & OBD-II Diagnostics',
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
      requestedServiceName: 'Oil & Filter Maintenance',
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
      requestedServiceName: 'Oil & Filter Maintenance',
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
      requestedServiceId: 'srv-inspection',
      requestedServiceName: 'Pre-Purchase Vehicle Inspection',
      problemDescription: 'Looking to buy from a private seller near New Dorp.',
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

function delay(ms = 220): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

export const mockAdapter = {
  async listBookings(filters: BookingFilters = {}): Promise<BookingRecord[]> {
    await delay(240);
    const all = [...loadBookings()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return filterBookings(all, filters);
  },

  async getBookingStats(): Promise<DashboardStats> {
    await delay(140);
    return computeDashboardStats(loadBookings());
  },

  async createBooking(payload: BookingPayload): Promise<BookingRecord> {
    await delay(360);
    const bookings = loadBookings();
    const services = loadServices();
    const matchedService = services.find((s) => s.id === payload.requestedServiceId);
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
      requestedServiceName: matchedService?.name ?? payload.requestedServiceName,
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
  },
};
