import type { ApiErrorShape, BookingPayload } from '../types';

export interface BookingSubmissionController {
  getKey(): string;
  isLocked(): boolean;
  resetKey(): string;
  run<T>(task: (idempotencyKey: string) => Promise<T>): Promise<
    | { skipped: true }
    | { skipped: false; result: T }
  >;
}

/**
 * Synchronous double-submit guard paired with a stable Idempotency-Key lifecycle:
 * - Blocks overlapping submissions before React re-renders.
 * - Keeps the same key across failures/timeouts so retries stay idempotent.
 * - Rotates to a fresh key only after success or an explicit reset.
 */
export function createBookingSubmissionController(
  generateKey: () => string
): BookingSubmissionController {
  let inFlight = false;
  let currentKey = generateKey();

  return {
    getKey() {
      return currentKey;
    },
    isLocked() {
      return inFlight;
    },
    resetKey() {
      currentKey = generateKey();
      return currentKey;
    },
    async run<T>(task: (idempotencyKey: string) => Promise<T>) {
      if (inFlight) {
        return { skipped: true as const };
      }
      inFlight = true;
      const keyForAttempt = currentKey;
      try {
        const result = await task(keyForAttempt);
        currentKey = generateKey();
        return { skipped: false as const, result };
      } finally {
        inFlight = false;
      }
    },
  };
}

export function formatBookingSubmitError(normalized: ApiErrorShape): string {
  if (!normalized.status) {
    return 'Could not confirm whether your booking request reached the server due to a connection or timeout issue. You can safely retry without creating a duplicate booking.';
  }
  return normalized.message;
}

export function createEmptyBookingForm(options: {
  todayIso: string;
  fullName?: string;
  serviceId?: string;
  serviceName?: string;
  boroughHint?: string;
}): BookingPayload {
  const { todayIso, fullName = '', serviceId = '', serviceName = '', boroughHint = '' } = options;
  return {
    fullName,
    phoneNumber: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    requestedServiceId: serviceId,
    requestedServiceName: serviceName,
    problemDescription: '',
    serviceAddress: boroughHint ? `${boroughHint}, NY` : '',
    zipCode: '',
    preferredDate: todayIso,
    preferredTime: '10:00 AM',
  };
}
