import { BookingStatus } from '../types';
import type {
  AuthUser,
  BookingPayload,
  BookingRecord,
  BookingUpdatePatch,
  BusinessSettings,
  CustomerSummary,
  DashboardStats,
  ServiceItem,
  ServicePayload,
  RepairPhotoItem,
  TestimonialItem,
} from '../types';
import type {
  ApiBooking,
  ApiBookingStatus,
  ApiCreateBookingPayload,
  ApiCustomer,
  ApiRepairPhoto,
  ApiService,
  ApiServicePayload,
  ApiSettings,
  ApiStats,
  ApiTestimonial,
  ApiUpdateBookingPayload,
  ApiUser,
} from '../types/api';

const VALID_STATUSES = new Set<string>(Object.values(BookingStatus));

export function parseWireStatus(status: string): BookingStatus {
  if (VALID_STATUSES.has(status)) {
    return status as BookingStatus;
  }
  return BookingStatus.PENDING;
}

/**
 * Converts UI time labels ("10:00 AM", "02:00 PM") or 24-hour times ("14:00", "14:00:00")
 * into wire format ("HH:MM", 24-hour).
 */
export function toWireTime(input: string): string {
  const trimmed = input.trim();
  const twelveHour = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed);
  if (twelveHour) {
    let hour = Number(twelveHour[1]);
    const minute = twelveHour[2];
    const period = twelveHour[3].toUpperCase();
    if (period === 'AM' && hour === 12) hour = 0;
    if (period === 'PM' && hour < 12) hour += 12;
    return `${String(hour).padStart(2, '0')}:${minute}`;
  }

  const twentyFourHour = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
  if (twentyFourHour) {
    const hour = Number(twentyFourHour[1]);
    const minute = Number(twentyFourHour[2]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    }
  }

  return trimmed;
}

/**
 * Converts wire 24-hour times ("14:00", "14:00:00") into UI labels ("02:00 PM").
 */
export function fromWireTime(input: string): string {
  const trimmed = input.trim();
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
  if (!match) return trimmed;
  const rawHour = Number(match[1]);
  const minute = match[2];
  if (Number.isNaN(rawHour) || rawHour < 0 || rawHour > 23) return trimmed;
  const period = rawHour >= 12 ? 'PM' : 'AM';
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return `${String(hour12).padStart(2, '0')}:${minute} ${period}`;
}

export function toNumericId(id: string): number {
  const parsed = Number(id.trim());
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid numeric identifier: "${id}".`);
  }
  return parsed;
}

export function mapUserFromApi(dto: ApiUser): AuthUser {
  return {
    id: String(dto.id),
    username: dto.username,
    email: dto.email,
    firstName: dto.first_name,
    lastName: dto.last_name,
    role: dto.role,
  };
}

export function mapServiceFromApi(dto: ApiService): ServiceItem {
  return {
    id: String(dto.id),
    name: dto.name,
    category: dto.category,
    shortDescription: dto.short_description,
    estimatedDuration: dto.estimated_duration,
    priceNote: dto.price_note,
    isActive: dto.is_active,
    displayOrder: dto.display_order,
  };
}

export function mapServiceToApiPayload(payload: ServicePayload): ApiServicePayload {
  return {
    name: payload.name.trim(),
    category: payload.category.trim(),
    short_description: payload.shortDescription.trim(),
    estimated_duration: payload.estimatedDuration.trim(),
    price_note: payload.priceNote.trim(),
    is_active: payload.isActive,
    ...(payload.displayOrder !== undefined ? { display_order: payload.displayOrder } : {}),
  };
}

export function mapServicePatchToApi(patch: Partial<ServicePayload>): Partial<ApiServicePayload> {
  const body: Partial<ApiServicePayload> = {};
  if (patch.name !== undefined) body.name = patch.name.trim();
  if (patch.category !== undefined) body.category = patch.category.trim();
  if (patch.shortDescription !== undefined) body.short_description = patch.shortDescription.trim();
  if (patch.estimatedDuration !== undefined) body.estimated_duration = patch.estimatedDuration.trim();
  if (patch.priceNote !== undefined) body.price_note = patch.priceNote.trim();
  if (patch.isActive !== undefined) body.is_active = patch.isActive;
  if (patch.displayOrder !== undefined) body.display_order = patch.displayOrder;
  return body;
}

export function mapBookingFromApi(dto: ApiBooking): BookingRecord {
  return {
    id: String(dto.id),
    referenceCode: dto.reference_code,
    fullName: dto.full_name,
    phoneNumber: dto.phone_number,
    vehicleMake: dto.vehicle_make,
    vehicleModel: dto.vehicle_model,
    vehicleYear: dto.vehicle_year,
    requestedServiceId: String(dto.requested_service),
    requestedServiceName: dto.requested_service_name,
    problemDescription: dto.problem_description,
    serviceAddress: dto.service_address,
    zipCode: dto.zip_code,
    preferredDate: dto.preferred_date,
    preferredTime: fromWireTime(dto.preferred_time),
    status: parseWireStatus(dto.status),
    adminNotes: dto.admin_notes,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export function mapBookingToCreatePayload(payload: BookingPayload): ApiCreateBookingPayload {
  return {
    full_name: payload.fullName.trim(),
    phone_number: payload.phoneNumber.trim(),
    vehicle_make: payload.vehicleMake.trim(),
    vehicle_model: payload.vehicleModel.trim(),
    vehicle_year: Number(payload.vehicleYear),
    requested_service: toNumericId(payload.requestedServiceId),
    problem_description: payload.problemDescription.trim(),
    service_address: payload.serviceAddress.trim(),
    zip_code: payload.zipCode.trim(),
    preferred_date: payload.preferredDate.trim(),
    preferred_time: toWireTime(payload.preferredTime),
  };
}

export function mapBookingPatchToApi(patch: BookingUpdatePatch): ApiUpdateBookingPayload {
  const body: ApiUpdateBookingPayload = {};
  if (patch.status !== undefined) {
    body.status = patch.status as ApiBookingStatus;
  }
  if (patch.adminNotes !== undefined) {
    body.admin_notes = patch.adminNotes;
  }
  if (patch.preferredDate !== undefined) {
    body.preferred_date = patch.preferredDate;
  }
  if (patch.preferredTime !== undefined) {
    body.preferred_time = toWireTime(patch.preferredTime);
  }
  return body;
}

export function mapStatsFromApi(dto: ApiStats): DashboardStats {
  return {
    totalBookings: dto.total_bookings,
    pendingBookings: dto.pending_bookings,
    confirmedBookings: dto.confirmed_bookings,
    onTheWayBookings: dto.on_the_way_bookings,
    inProgressBookings: dto.in_progress_bookings,
    completedJobs: dto.completed_jobs,
    cancelledBookings: dto.cancelled_bookings,
  };
}

export function mapCustomerFromApi(dto: ApiCustomer): CustomerSummary {
  return {
    id: dto.id,
    fullName: dto.full_name,
    phoneNumber: dto.phone_number,
    totalBookings: dto.total_bookings,
    completedBookings: dto.completed_bookings,
    latestServiceAddress: dto.latest_service_address,
    latestZipCode: dto.latest_zip_code,
    vehicles: [...dto.vehicles],
    lastBookingDate: dto.last_booking_date,
    bookingIds: dto.booking_ids.map(String),
  };
}

export function mapSettingsFromApi(dto: ApiSettings): BusinessSettings {
  return {
    businessName: dto.business_name,
    slogan: dto.slogan,
    phoneDisplay: dto.phone_display,
    phoneHref: dto.phone_href,
    whatsappNumber: dto.whatsapp_number,
    email: dto.email,
    hoursDisplay: dto.hours_display,
    baseLocation: dto.base_location,
    dispatchNote: dto.dispatch_note,
    mechanicNamePlaceholder: dto.mechanic_name_placeholder,
    mechanicBioPlaceholder: dto.mechanic_bio_placeholder,
  };
}

export function mapSettingsPatchToApi(patch: Partial<BusinessSettings>): Partial<ApiSettings> {
  const body: Partial<ApiSettings> = {};
  if (patch.businessName !== undefined) body.business_name = patch.businessName;
  if (patch.slogan !== undefined) body.slogan = patch.slogan;
  if (patch.phoneDisplay !== undefined) body.phone_display = patch.phoneDisplay;
  if (patch.phoneHref !== undefined) body.phone_href = patch.phoneHref;
  if (patch.whatsappNumber !== undefined) body.whatsapp_number = patch.whatsappNumber;
  if (patch.email !== undefined) body.email = patch.email;
  if (patch.hoursDisplay !== undefined) body.hours_display = patch.hoursDisplay;
  if (patch.baseLocation !== undefined) body.base_location = patch.baseLocation;
  if (patch.dispatchNote !== undefined) body.dispatch_note = patch.dispatchNote;
  if (patch.mechanicNamePlaceholder !== undefined) {
    body.mechanic_name_placeholder = patch.mechanicNamePlaceholder;
  }
  if (patch.mechanicBioPlaceholder !== undefined) {
    body.mechanic_bio_placeholder = patch.mechanicBioPlaceholder;
  }
  return body;
}

export function mapTestimonialFromApi(dto: ApiTestimonial): TestimonialItem {
  return {
    id: String(dto.id),
    authorName: dto.author_name,
    borough: dto.borough,
    vehicleLabel: dto.vehicle_label,
    rating: dto.rating ?? 5,
    comment: dto.comment,
    isPublished: dto.is_published ?? true,
    createdAt: dto.created_at,
  };
}

export function mapRepairPhotoFromApi(dto: ApiRepairPhoto): RepairPhotoItem {
  return {
    id: String(dto.id),
    title: dto.title,
    vehicleLabel: dto.vehicle_label,
    borough: dto.borough,
    serviceName: dto.service_name,
    caption: dto.caption,
    imageUrl: dto.image_url,
    isPublished: dto.is_published,
    createdAt: dto.created_at,
  };
}

const API_FIELD_TO_FORM: Record<string, string> = {
  full_name: 'fullName',
  phone_number: 'phoneNumber',
  vehicle_make: 'vehicleMake',
  vehicle_model: 'vehicleModel',
  vehicle_year: 'vehicleYear',
  requested_service: 'requestedServiceId',
  problem_description: 'problemDescription',
  service_address: 'serviceAddress',
  zip_code: 'zipCode',
  preferred_date: 'preferredDate',
  preferred_time: 'preferredTime',
  first_name: 'firstName',
  last_name: 'lastName',
  short_description: 'shortDescription',
  estimated_duration: 'estimatedDuration',
  price_note: 'priceNote',
  is_active: 'isActive',
  display_order: 'displayOrder',
  admin_notes: 'adminNotes',
};

export function mapApiFieldKey(key: string): string {
  return API_FIELD_TO_FORM[key] ?? key;
}
