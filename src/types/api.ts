/**
 * Raw snake_case JSON wire types matching the Django REST Framework API contract.
 */

export type ApiBookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'ON_THE_WAY'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type ApiUserRole = 'CUSTOMER' | 'MECHANIC';

export interface ApiUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: ApiUserRole;
}

export interface ApiTokenPair {
  access: string;
  refresh: string;
}

export interface ApiService {
  id: number;
  name: string;
  category: string;
  short_description: string;
  estimated_duration: string;
  price_note: string;
  is_active: boolean;
  display_order: number;
}

export interface ApiServicePayload {
  name: string;
  category: string;
  short_description: string;
  estimated_duration: string;
  price_note: string;
  is_active: boolean;
  display_order?: number;
}

export interface ApiBooking {
  id: number;
  reference_code: string;
  full_name: string;
  phone_number: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  requested_service: number;
  requested_service_name: string;
  problem_description: string;
  service_address: string;
  zip_code: string;
  preferred_date: string;
  preferred_time: string;
  status: ApiBookingStatus;
  admin_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ApiCreateBookingPayload {
  full_name: string;
  phone_number: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  requested_service: number;
  problem_description: string;
  service_address: string;
  zip_code: string;
  preferred_date: string;
  preferred_time: string;
}

export interface ApiUpdateBookingPayload {
  status?: ApiBookingStatus;
  admin_notes?: string;
  preferred_date?: string;
  preferred_time?: string;
}

export interface ApiStats {
  total_bookings: number;
  pending_bookings: number;
  confirmed_bookings: number;
  on_the_way_bookings: number;
  in_progress_bookings: number;
  completed_jobs: number;
  cancelled_bookings: number;
}

export interface ApiPaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiCustomer {
  id: string;
  full_name: string;
  phone_number: string;
  total_bookings: number;
  completed_bookings: number;
  latest_service_address: string;
  latest_zip_code: string;
  vehicles: string[];
  last_booking_date: string;
  booking_ids: number[];
}

export interface ApiSettings {
  business_name: string;
  slogan: string;
  phone_display: string;
  phone_href: string;
  whatsapp_number: string;
  email: string;
  hours_display: string;
  base_location: string;
  dispatch_note: string;
  mechanic_name_placeholder: string;
  mechanic_bio_placeholder: string;
}

export interface ApiTestimonial {
  id: number;
  author_name: string;
  borough: string;
  vehicle_label: string;
  rating: number;
  comment: string;
  is_published?: boolean;
  created_at: string;
}

export interface ApiCreateTestimonialPayload {
  author_name?: string;
  borough: string;
  vehicle_label?: string;
  rating: number;
  comment: string;
}

export interface ApiRepairPhoto {
  id: number;
  title: string;
  vehicle_label: string;
  borough: string;
  service_name: string;
  caption: string;
  image_url: string;
  is_published: boolean;
  created_at: string;
}
