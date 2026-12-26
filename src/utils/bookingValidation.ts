import type { BookingPayload } from '../types';

export type BookingFieldErrors = Partial<Record<keyof BookingPayload, string>>;

const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s().-]+$/;

export function normalizePhoneDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function validateBookingPayload(
  payload: BookingPayload,
  referenceDateIso?: string
): BookingFieldErrors {
  const errors: BookingFieldErrors = {};

  if (payload.fullName.trim().length < 2) {
    errors.fullName = 'Enter the full name of the person meeting the mechanic.';
  }

  const trimmedPhone = payload.phoneNumber.trim();
  const phoneDigits = normalizePhoneDigits(trimmedPhone);
  if (
    !PHONE_ALLOWED_PATTERN.test(trimmedPhone) ||
    phoneDigits.length < 10 ||
    phoneDigits.length > 15
  ) {
    errors.phoneNumber = 'Enter a valid phone number (10–15 digits).';
  }

  if (payload.vehicleMake.trim().length < 2) {
    errors.vehicleMake = 'Enter the vehicle make (e.g., Toyota, Honda, Ford).';
  }

  if (payload.vehicleModel.trim().length < 1) {
    errors.vehicleModel = 'Enter the vehicle model.';
  }

  const currentYear = new Date().getFullYear();
  const parsedYear = Number(payload.vehicleYear.trim());
  if (
    !payload.vehicleYear.trim() ||
    !Number.isInteger(parsedYear) ||
    parsedYear < 1960 ||
    parsedYear > currentYear + 1
  ) {
    errors.vehicleYear = `Enter a valid model year between 1960 and ${currentYear + 1}.`;
  }

  if (!payload.requestedServiceId.trim()) {
    errors.requestedServiceId = 'Select the service you need.';
  }

  if (payload.problemDescription.trim().length < 10) {
    errors.problemDescription = 'Describe the issue or service needed (at least 10 characters).';
  }

  if (payload.serviceAddress.trim().length < 5) {
    errors.serviceAddress = 'Enter the street address or parking location in NYC.';
  }

  if (!/^\d{5}$/.test(payload.zipCode.trim())) {
    errors.zipCode = 'Enter a valid 5-digit ZIP code.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.preferredDate.trim())) {
    errors.preferredDate = 'Select a preferred service date.';
  } else {
    const todayIso = referenceDateIso ?? getLocalTodayIso();
    if (payload.preferredDate < todayIso) {
      errors.preferredDate = 'Preferred date cannot be in the past.';
    }
  }

  if (!payload.preferredTime.trim()) {
    errors.preferredTime = 'Select a preferred time window.';
  }

  return errors;
}

export function hasValidationErrors(errors: BookingFieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function getLocalTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidNycZip(zip: string): boolean {
  const trimmed = zip.trim();
  if (!/^\d{5}$/.test(trimmed)) return false;
  const num = Number(trimmed);
  // NYC ZIP codes fall across Manhattan (100xx-102xx), Bronx (104xx),
  // Staten Island (103xx), Brooklyn (112xx), Queens (110xx, 111xx, 113xx, 114xx, 116xx)
  return (
    (num >= 10001 && num <= 10299) ||
    (num >= 10301 && num <= 10314) ||
    (num >= 10451 && num <= 10475) ||
    (num >= 11001 && num <= 11005) ||
    (num >= 11101 && num <= 11109) ||
    (num >= 11201 && num <= 11256) ||
    (num >= 11351 && num <= 11499) ||
    (num >= 11690 && num <= 11697)
  );
}
