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
  requestedServiceId: '1',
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
  assert.equal(isValidNycZip('1121'), false);
  assert.equal(isValidNycZip('112170'), false);
});

test('enforces phone digit boundaries (10 to 15 digits)', () => {
  const nineDigits = validateBookingPayload({ ...validPayload, phoneNumber: '212555014' }, '2026-12-19');
  assert.equal(nineDigits.phoneNumber, 'Enter a valid phone number (10–15 digits).');

  const tenDigits = validateBookingPayload({ ...validPayload, phoneNumber: '2125550144' }, '2026-12-19');
  assert.equal(tenDigits.phoneNumber, undefined);

  const fifteenDigits = validateBookingPayload(
    { ...validPayload, phoneNumber: '+123 456 789 012 345' },
    '2026-12-19'
  );
  assert.equal(fifteenDigits.phoneNumber, undefined);

  const sixteenDigits = validateBookingPayload(
    { ...validPayload, phoneNumber: '1234567890123456' },
    '2026-12-19'
  );
  assert.equal(sixteenDigits.phoneNumber, 'Enter a valid phone number (10–15 digits).');
});

test('enforces vehicle year boundaries (1960 to current year + 1)', () => {
  const maxYear = new Date().getFullYear() + 1;

  assert.ok(validateBookingPayload({ ...validPayload, vehicleYear: '1959' }, '2026-12-19').vehicleYear);
  assert.equal(
    validateBookingPayload({ ...validPayload, vehicleYear: '1960' }, '2026-12-19').vehicleYear,
    undefined
  );
  assert.equal(
    validateBookingPayload({ ...validPayload, vehicleYear: String(maxYear) }, '2026-12-19').vehicleYear,
    undefined
  );
  assert.ok(
    validateBookingPayload({ ...validPayload, vehicleYear: String(maxYear + 1) }, '2026-12-19')
      .vehicleYear
  );
});

test('rejects past dates and accepts same-day dates', () => {
  assert.ok(
    validateBookingPayload({ ...validPayload, preferredDate: '2026-12-18' }, '2026-12-19')
      .preferredDate
  );
  assert.equal(
    validateBookingPayload({ ...validPayload, preferredDate: '2026-12-19' }, '2026-12-19')
      .preferredDate,
    undefined
  );
});

test('rejects letters and disallowed symbols in phone numbers while allowing international formats', () => {
  for (const invalidPhone of ['212-555-ABCD', '212#555*0144', '123+4567890', 'call 2125550144']) {
    const errors = validateBookingPayload(
      { ...validPayload, phoneNumber: invalidPhone },
      '2026-12-19'
    );
    assert.equal(errors.phoneNumber, 'Enter a valid phone number (10–15 digits).');
  }

  for (const validPhone of ['+1 (212) 555-0144', '+44 20 7946 0958', '212-555-0144']) {
    const errors = validateBookingPayload(
      { ...validPayload, phoneNumber: validPhone },
      '2026-12-19'
    );
    assert.equal(errors.phoneNumber, undefined);
  }
});

test('enforces vehicleMake minimum trimmed length of 2 characters', () => {
  assert.ok(
    validateBookingPayload({ ...validPayload, vehicleMake: 'A' }, '2026-12-19').vehicleMake
  );
  assert.ok(
    validateBookingPayload({ ...validPayload, vehicleMake: ' A ' }, '2026-12-19').vehicleMake
  );
  assert.equal(
    validateBookingPayload({ ...validPayload, vehicleMake: 'VW' }, '2026-12-19').vehicleMake,
    undefined
  );
});
