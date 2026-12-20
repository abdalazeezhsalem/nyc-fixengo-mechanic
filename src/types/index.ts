export enum BookingStatus {
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  ON_THE_WAY = 'On The Way',
  IN_PROGRESS = 'In Progress',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
}

export const ALL_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.ON_THE_WAY,
  BookingStatus.IN_PROGRESS,
  BookingStatus.COMPLETED,
  BookingStatus.CANCELLED,
];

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
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
  isSampleRecord?: boolean;
}

export interface BookingFilters {
  status?: BookingStatus | 'ALL';
  search?: string;
  preferredDate?: string;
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
  comment: string;
  createdAt: string;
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
