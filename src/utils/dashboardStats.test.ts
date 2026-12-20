import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardStats,
  filterBookings,
  deriveCustomersFromBookings,
  formatStatusPercent,
} from './dashboardStats';
import { BookingStatus } from '../types';
import type { BookingRecord } from '../types';

const sampleBookings: BookingRecord[] = [
  {
    id: '1',
    referenceCode: 'NYC-1001',
    fullName: 'Taylor Brooks',
    phoneNumber: '(718) 555-0101',
    vehicleMake: 'Toyota',
    vehicleModel: 'Camry',
    vehicleYear: 2018,
    requestedServiceId: '1',
    requestedServiceName: 'Battery & Alternator',
    problemDescription: 'Car clicks when turning the key.',
    serviceAddress: '120 Court St, Brooklyn',
    zipCode: '11201',
    preferredDate: '2026-12-20',
    preferredTime: '09:00 AM',
    status: BookingStatus.PENDING,
    adminNotes: '',
    createdAt: '2026-12-19T10:00:00Z',
    updatedAt: '2026-12-19T10:00:00Z',
  },
  {
    id: '2',
    referenceCode: 'NYC-1002',
    fullName: 'Taylor Brooks',
    phoneNumber: '(718) 555-0101',
    vehicleMake: 'Toyota',
    vehicleModel: 'RAV4',
    vehicleYear: 2021,
    requestedServiceId: '2',
    requestedServiceName: 'Oil & Filter Change',
    problemDescription: 'Routine 5,000 mile oil service.',
    serviceAddress: '125 Court St, Brooklyn',
    zipCode: '11201',
    preferredDate: '2026-12-22',
    preferredTime: '01:00 PM',
    status: BookingStatus.COMPLETED,
    adminNotes: '',
    createdAt: '2026-12-18T10:00:00Z',
    updatedAt: '2026-12-19T12:00:00Z',
  },
  {
    id: '3',
    referenceCode: 'NYC-1003',
    fullName: 'Devon Reed',
    phoneNumber: '(212) 555-0192',
    vehicleMake: 'Ford',
    vehicleModel: 'Escape',
    vehicleYear: 2017,
    requestedServiceId: '3',
    requestedServiceName: 'Brake Pad & Rotor Service',
    problemDescription: 'Rear brake vibration during highway braking.',
    serviceAddress: '310 W 42nd St, Manhattan',
    zipCode: '10036',
    preferredDate: '2026-12-21',
    preferredTime: '11:00 AM',
    status: BookingStatus.CONFIRMED,
    adminNotes: '',
    createdAt: '2026-12-19T09:00:00Z',
    updatedAt: '2026-12-19T09:30:00Z',
  },
];

test('computes accurate dashboard status counts', () => {
  const stats = computeDashboardStats(sampleBookings);
  assert.equal(stats.totalBookings, 3);
  assert.equal(stats.pendingBookings, 1);
  assert.equal(stats.confirmedBookings, 1);
  assert.equal(stats.onTheWayBookings, 0);
  assert.equal(stats.inProgressBookings, 0);
  assert.equal(stats.completedJobs, 1);
  assert.equal(stats.cancelledBookings, 0);
});

test('filters bookings by status, preferred date, and search term', () => {
  assert.equal(
    filterBookings(sampleBookings, { status: BookingStatus.CONFIRMED }).length,
    1
  );
  assert.equal(
    filterBookings(sampleBookings, { preferredDate: '2026-12-22' })[0].referenceCode,
    'NYC-1002'
  );
  assert.equal(
    filterBookings(sampleBookings, { search: '10036' })[0].referenceCode,
    'NYC-1003'
  );
  assert.equal(
    filterBookings(sampleBookings, { search: 'RAV4' }).length,
    1
  );
});

test('groups returning customers by phone and tracks vehicles', () => {
  const customers = deriveCustomersFromBookings(sampleBookings);
  assert.equal(customers.length, 2);
  const taylor = customers.find((c) => c.fullName === 'Taylor Brooks');
  assert.ok(taylor);
  assert.equal(taylor.totalBookings, 2);
  assert.equal(taylor.completedBookings, 1);
  assert.equal(taylor.vehicles.length, 2);
  assert.equal(taylor.latestServiceAddress, '125 Court St, Brooklyn');
});

test('handles zero denominator safely in status percentages', () => {
  assert.equal(formatStatusPercent(2, 0), 0);
  assert.equal(formatStatusPercent(1, 4), 25);
});
