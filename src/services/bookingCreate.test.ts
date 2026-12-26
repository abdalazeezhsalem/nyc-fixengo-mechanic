import test from 'node:test';
import assert from 'node:assert/strict';
import { apiClient, normalizeApiError } from './api';
import { bookingsService } from './bookingsService';
import { DEFAULT_SERVICES, mockAdapter } from './mockAdapter';
import {
  createBookingSubmissionController,
  createEmptyBookingForm,
  formatBookingSubmitError,
} from '../utils/bookingSubmission';
import type { BookingPayload } from '../types';
import type { ApiBooking } from '../types/api';

const basePayload: BookingPayload = {
  fullName: 'Jordan Ellis',
  phoneNumber: '(212) 555-0144',
  vehicleMake: 'Honda',
  vehicleModel: 'Civic',
  vehicleYear: '2020',
  requestedServiceId: 'srv-oil',
  requestedServiceName: 'Oil Change',
  problemDescription: 'Routine oil and filter change needed.',
  serviceAddress: '412 Atlantic Ave, Brooklyn',
  zipCode: '11217',
  preferredDate: '2026-12-28',
  preferredTime: '10:00 AM',
};

function makeApiBooking(id = 1): ApiBooking {
  return {
    id,
    reference_code: `NYC-${1000 + id}`,
    full_name: basePayload.fullName,
    phone_number: basePayload.phoneNumber,
    vehicle_make: basePayload.vehicleMake,
    vehicle_model: basePayload.vehicleModel,
    vehicle_year: 2020,
    requested_service: 1,
    requested_service_name: 'Oil Change',
    problem_description: basePayload.problemDescription,
    service_address: basePayload.serviceAddress,
    zip_code: basePayload.zipCode,
    preferred_date: basePayload.preferredDate,
    preferred_time: '10:00',
    status: 'PENDING',
    created_at: '2026-12-26T12:00:00Z',
    updated_at: '2026-12-26T12:00:00Z',
  };
}

test('createBookingSubmissionController blocks rapid double submits, reuses key on retry, and rotates after success', async () => {
  let seq = 0;
  const controller = createBookingSubmissionController(() => `key-${++seq}`);
  const seenKeys: string[] = [];

  let releaseFirst!: () => void;
  const firstPromise = controller.run(
    (key) =>
      new Promise<string>((resolve) => {
        seenKeys.push(key);
        releaseFirst = () => resolve('created-1');
      })
  );

  // Synchronous second click while first request is still pending must be skipped.
  const skipped = await controller.run(async (key) => {
    seenKeys.push(key);
    return 'should-not-run';
  });
  assert.deepEqual(skipped, { skipped: true });
  assert.equal(seenKeys.length, 1);
  assert.equal(seenKeys[0], 'key-1');

  releaseFirst();
  const firstOutcome = await firstPromise;
  assert.deepEqual(firstOutcome, { skipped: false, result: 'created-1' });
  // Success rotates to a fresh key for the next booking.
  assert.equal(controller.getKey(), 'key-2');

  // Timeout failure keeps the same key so retrying stays idempotent.
  await assert.rejects(
    () =>
      controller.run(async (key) => {
        seenKeys.push(key);
        throw new Error('timeout');
      }),
    /timeout/
  );
  assert.equal(controller.getKey(), 'key-2');

  const retryOutcome = await controller.run(async (key) => {
    seenKeys.push(key);
    return 'created-2';
  });
  assert.deepEqual(retryOutcome, { skipped: false, result: 'created-2' });
  assert.deepEqual(seenKeys, ['key-1', 'key-2', 'key-2']);
  assert.equal(controller.getKey(), 'key-3');

  // Explicit reset allocates a new key.
  assert.equal(controller.resetKey(), 'key-4');
});

test('formatBookingSubmitError gives retry-safe guidance for ambiguous timeout/network errors', () => {
  const ambiguous = formatBookingSubmitError({ message: 'The request timed out. Please try again.' });
  assert.match(ambiguous, /could not confirm/i);
  assert.match(ambiguous, /without creating a duplicate/i);

  const conflict = formatBookingSubmitError({
    status: 409,
    message: 'Idempotency-Key was already used with a different booking request.',
  });
  assert.equal(conflict, 'Idempotency-Key was already used with a different booking request.');
});

test('createEmptyBookingForm omits leading comma on borough hint and preserves customer name', () => {
  const withHint = createEmptyBookingForm({
    todayIso: '2026-12-26',
    fullName: 'Alex Morgan',
    serviceId: 'srv-oil',
    serviceName: 'Oil Change',
    boroughHint: 'Brooklyn',
  });
  assert.equal(withHint.serviceAddress, 'Brooklyn, NY');
  assert.equal(withHint.fullName, 'Alex Morgan');
  assert.equal(withHint.requestedServiceId, 'srv-oil');

  const withoutHint = createEmptyBookingForm({ todayIso: '2026-12-26' });
  assert.equal(withoutHint.serviceAddress, '');
  assert.equal(withoutHint.fullName, '');
});

test('bookingsService.create forwards explicit or generated Idempotency-Key header', async () => {
  const originalPost = apiClient.post;
  const capturedHeaders: Array<Record<string, unknown> | undefined> = [];

  (apiClient as unknown as { post: typeof apiClient.post }).post = (async (
    _url: string,
    _body: unknown,
    config?: { headers?: Record<string, unknown> }
  ) => {
    capturedHeaders.push(config?.headers);
    return { data: makeApiBooking(7) };
  }) as typeof apiClient.post;

  try {
    await bookingsService.create({ ...basePayload, requestedServiceId: '1' }, {
      idempotencyKey: 'explicit-idem-key-0001',
    });
    await bookingsService.create({ ...basePayload, requestedServiceId: '1' });

    assert.equal(capturedHeaders[0]?.['Idempotency-Key'], 'explicit-idem-key-0001');
    const generated = String(capturedHeaders[1]?.['Idempotency-Key'] ?? '');
    assert.match(generated, /^[A-Za-z0-9._:-]{8,128}$/);
  } finally {
    (apiClient as unknown as { post: typeof apiClient.post }).post = originalPost;
  }
});

test('mockAdapter.createBooking enforces active service check and Idempotency-Key semantics', async () => {
  const storage = new Map<string, string>();
  const originalWindow = (globalThis as { window?: unknown }).window;

  const services = [
    ...DEFAULT_SERVICES.map((s) => ({ ...s })),
    {
      id: 'srv-retired',
      name: 'Retired Service',
      category: 'Other',
      shortDescription: 'Inactive service.',
      estimatedDuration: '60 min',
      priceNote: 'N/A',
      isActive: false,
      displayOrder: 99,
    },
  ];
  storage.set('fixngo_mock_services_v1', JSON.stringify(services));
  storage.set('fixngo_mock_bookings_v1', JSON.stringify([]));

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
    // Missing service -> 400.
    await assert.rejects(
      () => mockAdapter.createBooking({ ...basePayload, requestedServiceId: 'srv-missing' }),
      (err: unknown) => normalizeApiError(err).status === 400
    );

    // Inactive service -> 400.
    await assert.rejects(
      () => mockAdapter.createBooking({ ...basePayload, requestedServiceId: 'srv-retired' }),
      (err: unknown) => normalizeApiError(err).status === 400
    );

    // New key creates 1 booking.
    const first = await mockAdapter.createBooking(basePayload, {
      idempotencyKey: 'mock-idem-key-0001',
    });
    assert.equal(first.referenceCode, 'NYC-1001');

    // Replay same key + same payload returns original booking without duplicate.
    const replay = await mockAdapter.createBooking(basePayload, {
      idempotencyKey: 'mock-idem-key-0001',
    });
    assert.equal(replay.id, first.id);
    assert.equal(replay.referenceCode, first.referenceCode);

    // Stored idempotency entry must not duplicate PII.
    const rawIdem = storage.get('fixngo_mock_booking_idempotency_v1') ?? '';
    assert.equal(rawIdem.includes(basePayload.fullName), false);
    assert.equal(rawIdem.includes(basePayload.phoneNumber), false);

    // Same key + modified payload -> 409 Conflict.
    await assert.rejects(
      () =>
        mockAdapter.createBooking(
          { ...basePayload, problemDescription: 'Changed issue description.' },
          { idempotencyKey: 'mock-idem-key-0001' }
        ),
      (err: unknown) => normalizeApiError(err).status === 409
    );

    // New key creates a second booking.
    const second = await mockAdapter.createBooking(basePayload, {
      idempotencyKey: 'mock-idem-key-0002',
    });
    assert.notEqual(second.id, first.id);
    assert.equal(second.referenceCode, 'NYC-1002');
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});
