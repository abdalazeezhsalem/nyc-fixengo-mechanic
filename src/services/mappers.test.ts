import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import {
  fromWireTime,
  mapBookingFromApi,
  mapBookingPatchToApi,
  mapBookingToCreatePayload,
  mapServiceFromApi,
  mapServiceToApiPayload,
  toNumericId,
  toWireTime,
} from './mappers';
import { normalizeApiError } from './api';
import { computeNextReferenceCode } from './mockAdapter';
import { BookingStatus, getAllowedNextStatuses } from '../types';
import type { ApiBooking, ApiService } from '../types/api';

function makeAxiosError(
  status: number | undefined,
  data: unknown,
  code?: string
): AxiosError {
  const config: InternalAxiosRequestConfig = {
    headers: new AxiosHeaders(),
    url: '/bookings/',
    method: 'post',
  };
  const response: AxiosResponse | undefined =
    status === undefined
      ? undefined
      : {
          status,
          statusText: String(status),
          headers: {},
          config,
          data,
        };
  return new AxiosError('Request failed', code, config, undefined, response);
}

test('converts time strings between UI 12h and wire 24h formats', () => {
  assert.equal(toWireTime('08:00 AM'), '08:00');
  assert.equal(toWireTime('12:00 AM'), '00:00');
  assert.equal(toWireTime('12:30 PM'), '12:30');
  assert.equal(toWireTime('02:00 PM'), '14:00');
  assert.equal(toWireTime('14:00:00'), '14:00');

  assert.equal(fromWireTime('00:00'), '12:00 AM');
  assert.equal(fromWireTime('09:15'), '09:15 AM');
  assert.equal(fromWireTime('12:00:00'), '12:00 PM');
  assert.equal(fromWireTime('15:30'), '03:30 PM');
});

test('maps bookings between wire DTO and domain model cleanly', () => {
  const dto: ApiBooking = {
    id: 42,
    reference_code: 'NYC-1042',
    full_name: 'Jordan Ellis',
    phone_number: '(212) 555-0144',
    vehicle_make: 'Honda',
    vehicle_model: 'Civic',
    vehicle_year: 2020,
    requested_service: 7,
    requested_service_name: 'Brake Pad & Rotor Service',
    problem_description: 'Front brakes squeak when stopping.',
    service_address: '450 Bergen St, Brooklyn',
    zip_code: '11217',
    preferred_date: '2026-12-22',
    preferred_time: '14:00',
    status: 'ON_THE_WAY',
    admin_notes: 'Bring ceramic pads.',
    created_at: '2026-12-20T12:00:00Z',
    updated_at: '2026-12-20T13:00:00Z',
  };

  const domain = mapBookingFromApi(dto);
  assert.equal(domain.id, '42');
  assert.equal(domain.requestedServiceId, '7');
  assert.equal(domain.preferredTime, '02:00 PM');
  assert.equal(domain.status, BookingStatus.ON_THE_WAY);

  const createPayload = mapBookingToCreatePayload({
    fullName: ' Jordan Ellis ',
    phoneNumber: ' (212) 555-0144 ',
    vehicleMake: 'Honda',
    vehicleModel: 'Civic',
    vehicleYear: '2020',
    requestedServiceId: domain.requestedServiceId,
    requestedServiceName: domain.requestedServiceName,
    problemDescription: 'Front brakes squeak when stopping.',
    serviceAddress: '450 Bergen St, Brooklyn',
    zipCode: '11217',
    preferredDate: '2026-12-22',
    preferredTime: domain.preferredTime,
  });
  assert.equal(createPayload.requested_service, 7);
  assert.equal(createPayload.vehicle_year, 2020);
  assert.equal(createPayload.preferred_time, '14:00');
  assert.equal(createPayload.full_name, 'Jordan Ellis');

  const patchPayload = mapBookingPatchToApi({
    status: BookingStatus.IN_PROGRESS,
    adminNotes: 'Arrived on site.',
    preferredTime: '03:30 PM',
  });
  assert.deepEqual(patchPayload, {
    status: 'IN_PROGRESS',
    admin_notes: 'Arrived on site.',
    preferred_time: '15:30',
  });
});

test('maps customer booking without admin_notes without injecting a fake empty string', () => {
  const customerDto: ApiBooking = {
    id: 99,
    reference_code: 'NYC-1099',
    full_name: 'Sam Rivera',
    phone_number: '(646) 555-0199',
    vehicle_make: 'Toyota',
    vehicle_model: 'Camry',
    vehicle_year: 2022,
    requested_service: 3,
    requested_service_name: 'Oil Change',
    problem_description: 'Regular oil change at home driveway.',
    service_address: '100 Queens Blvd, Queens',
    zip_code: '11375',
    preferred_date: '2026-12-25',
    preferred_time: '10:00',
    status: 'PENDING',
    created_at: '2026-12-20T12:00:00Z',
    updated_at: '2026-12-20T12:00:00Z',
  };

  const domain = mapBookingFromApi(customerDto);
  assert.equal(domain.id, '99');
  assert.equal(domain.requestedServiceName, 'Oil Change');
  assert.equal(domain.status, BookingStatus.PENDING);
  assert.equal(domain.adminNotes, undefined);
});

test('maps services between wire DTO and domain model cleanly', () => {
  const dto: ApiService = {
    id: 3,
    name: 'Battery Replacement',
    category: 'Electrical',
    short_description: 'Load test and replace battery on site.',
    estimated_duration: '45 min',
    price_note: 'Quote by battery spec',
    is_active: true,
    display_order: 2,
  };

  const domain = mapServiceFromApi(dto);
  assert.equal(domain.id, '3');
  assert.equal(domain.shortDescription, dto.short_description);
  assert.equal(domain.displayOrder, 2);

  const payload = mapServiceToApiPayload({
    name: ' Battery Replacement ',
    category: ' Electrical ',
    shortDescription: ' Load test and replace battery on site. ',
    estimatedDuration: '45 min',
    priceNote: 'Quote by battery spec',
    isActive: true,
    displayOrder: 2,
  });
  assert.deepEqual(payload, {
    name: 'Battery Replacement',
    category: 'Electrical',
    short_description: 'Load test and replace battery on site.',
    estimated_duration: '45 min',
    price_note: 'Quote by battery spec',
    is_active: true,
    display_order: 2,
  });

  assert.equal(toNumericId('42'), 42);
  assert.throws(() => toNumericId('srv-abc'));
});

test('enforces allowed booking status transitions', () => {
  assert.deepEqual(getAllowedNextStatuses(BookingStatus.PENDING), [
    BookingStatus.CONFIRMED,
    BookingStatus.CANCELLED,
  ]);
  assert.deepEqual(getAllowedNextStatuses(BookingStatus.CONFIRMED), [
    BookingStatus.ON_THE_WAY,
    BookingStatus.CANCELLED,
  ]);
  assert.deepEqual(getAllowedNextStatuses(BookingStatus.ON_THE_WAY), [
    BookingStatus.IN_PROGRESS,
    BookingStatus.CANCELLED,
  ]);
  assert.deepEqual(getAllowedNextStatuses(BookingStatus.IN_PROGRESS), [
    BookingStatus.COMPLETED,
    BookingStatus.CANCELLED,
  ]);
  assert.deepEqual(getAllowedNextStatuses(BookingStatus.COMPLETED), []);
  assert.deepEqual(getAllowedNextStatuses(BookingStatus.CANCELLED), []);
});

test('generates unique sequential NYC reference codes even after deletions', () => {
  assert.equal(computeNextReferenceCode([]), 'NYC-1001');
  assert.equal(
    computeNextReferenceCode([{ referenceCode: 'NYC-1001' }, { referenceCode: 'NYC-1005' }]),
    'NYC-1006'
  );
  assert.equal(
    computeNextReferenceCode([{ referenceCode: 'NYC-1010' }, { referenceCode: 'NYC-1002' }]),
    'NYC-1011'
  );
});

test('normalizes Axios errors accurately across network, auth, rate limit, server, and field errors', () => {
  const networkErr = normalizeApiError(makeAxiosError(undefined, undefined, 'ERR_NETWORK'));
  assert.match(networkErr.message, /Network error/i);
  assert.equal(networkErr.status, undefined);

  const timeoutErr = normalizeApiError(makeAxiosError(undefined, undefined, 'ECONNABORTED'));
  assert.match(timeoutErr.message, /timed out/i);

  const unauthErr = normalizeApiError(makeAxiosError(401, { detail: 'Token expired.' }));
  assert.equal(unauthErr.status, 401);
  assert.equal(unauthErr.message, 'Token expired.');

  const forbiddenErr = normalizeApiError(makeAxiosError(403, {}));
  assert.equal(forbiddenErr.status, 403);
  assert.match(forbiddenErr.message, /permission/i);

  const throttledErr = normalizeApiError(makeAxiosError(429, { detail: 'Slow down' }));
  assert.equal(throttledErr.status, 429);
  assert.equal(throttledErr.message, 'Too many attempts, please try again shortly.');

  const serverErr = normalizeApiError(makeAxiosError(500, '<html>500</html>'));
  assert.equal(serverErr.status, 500);
  assert.equal(serverErr.message, 'Server error (500)');

  const nonJsonBadReq = normalizeApiError(makeAxiosError(400, 'Bad Request'));
  assert.equal(nonJsonBadReq.status, 400);
  assert.equal(nonJsonBadReq.message, 'Server error (400)');

  const drfFields = normalizeApiError(
    makeAxiosError(400, {
      phone_number: ['Enter a valid phone number (10–15 digits).'],
      requested_service: ['Selected service is not available.'],
    })
  );
  assert.equal(drfFields.status, 400);
  assert.equal(
    drfFields.fieldErrors?.phoneNumber,
    'Enter a valid phone number (10–15 digits).'
  );
  assert.equal(
    drfFields.fieldErrors?.requestedServiceId,
    'Selected service is not available.'
  );
});
