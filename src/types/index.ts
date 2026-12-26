export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  ON_THE_WAY = 'ON_THE_WAY',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export const ALL_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.ON_THE_WAY,
  BookingStatus.IN_PROGRESS,
  BookingStatus.COMPLETED,
  BookingStatus.CANCELLED,
];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  [BookingStatus.PENDING]: 'Pending',
  [BookingStatus.CONFIRMED]: 'Confirmed',
  [BookingStatus.ON_THE_WAY]: 'On The Way',
  [BookingStatus.IN_PROGRESS]: 'In Progress',
  [BookingStatus.COMPLETED]: 'Completed',
  [BookingStatus.CANCELLED]: 'Cancelled',
};

const ALLOWED_NEXT_STATUSES: Record<BookingStatus, BookingStatus[]> = {
  [BookingStatus.PENDING]: [BookingStatus.CONFIRMED, BookingStatus.CANCELLED],
  [BookingStatus.CONFIRMED]: [BookingStatus.ON_THE_WAY, BookingStatus.CANCELLED],
  [BookingStatus.ON_THE_WAY]: [BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED],
  [BookingStatus.IN_PROGRESS]: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
  [BookingStatus.COMPLETED]: [],
  [BookingStatus.CANCELLED]: [],
};

export function getAllowedNextStatuses(status: BookingStatus): BookingStatus[] {
  return [...ALLOWED_NEXT_STATUSES[status]];
}

/**
 * Domain models normalize numeric backend integer IDs to strings so React keys,
 * <select> values, and mock adapter records share one consistent identifier type.
 * Mappers convert string IDs back to integers on outgoing live API payloads.
 */
export interface ServiceItem {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  estimatedDuration: string;
  priceNote: string;
  isActive: boolean;
  displayOrder: number;
}

export interface ServicePayload {
  name: string;
  category: string;
  shortDescription: string;
  estimatedDuration: string;
  priceNote: string;
  isActive: boolean;
  displayOrder?: number;
}

export interface BookingPayload {
  fullName: string;
  phoneNumber: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: string;
  requestedServiceId: string;
  requestedServiceName: string;
  problemDescription: string;
  serviceAddress: string;
  zipCode: string;
  preferredDate: string;
  preferredTime: string;
}

export interface BookingRecord {
  id: string;
  referenceCode: string;
  fullName: string;
  phoneNumber: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  requestedServiceId: string;
  requestedServiceName: string;
  problemDescription: string;
  serviceAddress: string;
  zipCode: string;
  preferredDate: string;
  preferredTime: string;
  status: BookingStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
  isSampleRecord?: boolean;
}

export type BookingUpdatePatch = Partial<
  Pick<BookingRecord, 'status' | 'adminNotes' | 'preferredDate' | 'preferredTime'>
>;

export interface BookingFilters {
  status?: BookingStatus | 'ALL';
  search?: string;
  preferredDate?: string;
  preferredDateAfter?: string;
  preferredDateBefore?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  results: T[];
}

export interface DashboardStats {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedJobs: number;
  onTheWayBookings: number;
  inProgressBookings: number;
  cancelledBookings: number;
}

export interface CustomerSummary {
  id: string;
  fullName: string;
  phoneNumber: string;
  totalBookings: number;
  completedBookings: number;
  latestServiceAddress: string;
  latestZipCode: string;
  vehicles: string[];
  lastBookingDate: string;
  bookingIds: string[];
}

export interface BusinessSettings {
  businessName: string;
  slogan: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  email: string;
  hoursDisplay: string;
  baseLocation: string;
  dispatchNote: string;
  mechanicNamePlaceholder: string;
  mechanicBioPlaceholder: string;
}

export interface TestimonialItem {
  id: string;
  authorName: string;
  borough: string;
  vehicleLabel: string;
  rating: number;
  comment: string;
  isPublished?: boolean;
  createdAt: string;
}

export interface CreateTestimonialPayload {
  authorName?: string;
  borough: string;
  vehicleLabel?: string;
  rating: number;
  comment: string;
}

export interface RepairPhotoItem {
  id: string;
  title: string;
  vehicleLabel: string;
  borough: string;
  serviceName: string;
  caption: string;
  imageUrl: string;
  isPublished: boolean;
  createdAt: string;
}

export interface CreateRepairPhotoPayload {
  image?: File;
  imageUrl?: string;
  title: string;
  vehicleLabel?: string;
  borough?: string;
  serviceName?: string;
  caption?: string;
  isPublished?: boolean;
}

export interface BoroughArea {
  id: string;
  name: string;
  summary: string;
  neighborhoods: string[];
  zipPrefixes: string[];
}

export interface ApiErrorShape {
  message: string;
  status?: number;
  fieldErrors?: Record<string, string>;
}

export type UserRole = 'CUSTOMER' | 'MECHANIC';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

export interface CustomerRegisterPayload {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}
