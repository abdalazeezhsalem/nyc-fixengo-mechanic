import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateBookingPayload,
  hasValidationErrors,
  isValidNycZip,
} from './bookingValidation';
import type { BookingPayload } from '../types';

const validPayload: BookingPayload = {
  fullName: 'Jordan Ellis',
  phoneNumber: '(212) 555-0144',
  vehicleMake: 'Honda',
  vehicleModel: 'Civic',
  vehicleYear: '2019',
  requestedServiceId: 'srv-brakes',
  requestedServiceName: 'Brake Pad & Rotor Service',
  problemDescription: 'Front brakes squeak loudly when stopping at low speed.',
  serviceAddress: '450 Bergen St, Brooklyn',
  zipCode: '11217',
  preferredDate: '2026-12-22',
  preferredTime: '10:00 AM',
};

test('accepts a complete valid booking payload', () => {
  const errors = validateBookingPayload(validPayload, '2026-12-19');
  assert.equal(hasValidationErrors(errors), false);
});

test('flags missing or invalid fields accurately', () => {
  const errors = validateBookingPayload(
    {
      ...validPayload,
      fullName: 'A',
      phoneNumber: '12345',
      vehicleYear: '1950',
      problemDescription: 'short',
      zipCode: '1121',
      preferredDate: '2026-12-01',
    },
    '2026-12-19'
  );
  assert.ok(errors.fullName);
  assert.ok(errors.phoneNumber);
  assert.ok(errors.vehicleYear);
  assert.ok(errors.problemDescription);
  assert.ok(errors.zipCode);
  assert.ok(errors.preferredDate);
});

test('recognizes valid NYC borough ZIP codes', () => {
  assert.equal(isValidNycZip('10001'), true);
  assert.equal(isValidNycZip('11217'), true);
  assert.equal(isValidNycZip('11375'), true);
  assert.equal(isValidNycZip('10451'), true);
  assert.equal(isValidNycZip('10301'), true);
  assert.equal(isValidNycZip('90210'), false);
});
