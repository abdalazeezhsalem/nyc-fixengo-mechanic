import { BookingStatus } from '../types';
import type { BookingFilters, BookingRecord, CustomerSummary, DashboardStats } from '../types';

export function computeDashboardStats(bookings: BookingRecord[]): DashboardStats {
  const stats: DashboardStats = {
    totalBookings: bookings.length,
    pendingBookings: 0,
    confirmedBookings: 0,
    completedJobs: 0,
    onTheWayBookings: 0,
    inProgressBookings: 0,
    cancelledBookings: 0,
  };

  for (const booking of bookings) {
    switch (booking.status) {
      case BookingStatus.PENDING:
        stats.pendingBookings += 1;
        break;
      case BookingStatus.CONFIRMED:
        stats.confirmedBookings += 1;
        break;
      case BookingStatus.ON_THE_WAY:
        stats.onTheWayBookings += 1;
        break;
      case BookingStatus.IN_PROGRESS:
        stats.inProgressBookings += 1;
        break;
      case BookingStatus.COMPLETED:
        stats.completedJobs += 1;
        break;
      case BookingStatus.CANCELLED:
        stats.cancelledBookings += 1;
        break;
    }
  }

  return stats;
}

export function filterBookings(
  bookings: BookingRecord[],
  filters: BookingFilters
): BookingRecord[] {
  const search = (filters.search ?? '').trim().toLowerCase();

  return bookings.filter((booking) => {
    if (filters.status && filters.status !== 'ALL' && booking.status !== filters.status) {
      return false;
    }

    if (filters.preferredDate && booking.preferredDate !== filters.preferredDate) {
      return false;
    }

    if (filters.preferredDateAfter && booking.preferredDate < filters.preferredDateAfter) {
      return false;
    }

    if (filters.preferredDateBefore && booking.preferredDate > filters.preferredDateBefore) {
      return false;
    }

    if (search) {
      const haystack = [
        booking.referenceCode,
        booking.fullName,
        booking.phoneNumber,
        booking.vehicleMake,
        booking.vehicleModel,
        String(booking.vehicleYear),
        booking.requestedServiceName,
        booking.serviceAddress,
        booking.zipCode,
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(search)) {
        return false;
      }
    }

    return true;
  });
}

export function deriveCustomersFromBookings(bookings: BookingRecord[]): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();

  for (const booking of bookings) {
    const normalizedPhone = booking.phoneNumber.replace(/\D/g, '') || booking.fullName.toLowerCase();
    const vehicleLabel = `${booking.vehicleYear} ${booking.vehicleMake} ${booking.vehicleModel}`;
    const existing = map.get(normalizedPhone);

    if (!existing) {
      map.set(normalizedPhone, {
        id: `cust-${normalizedPhone}`,
        fullName: booking.fullName,
        phoneNumber: booking.phoneNumber,
        totalBookings: 1,
        completedBookings: booking.status === BookingStatus.COMPLETED ? 1 : 0,
        latestServiceAddress: booking.serviceAddress,
        latestZipCode: booking.zipCode,
        vehicles: [vehicleLabel],
        lastBookingDate: booking.preferredDate,
        bookingIds: [booking.id],
      });
    } else {
      existing.totalBookings += 1;
      if (booking.status === BookingStatus.COMPLETED) {
        existing.completedBookings += 1;
      }
      if (!existing.vehicles.includes(vehicleLabel)) {
        existing.vehicles.push(vehicleLabel);
      }
      if (booking.preferredDate >= existing.lastBookingDate) {
        existing.lastBookingDate = booking.preferredDate;
        existing.latestServiceAddress = booking.serviceAddress;
        existing.latestZipCode = booking.zipCode;
      }
      existing.bookingIds.push(booking.id);
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    b.lastBookingDate.localeCompare(a.lastBookingDate)
  );
}

export function buildCalendarDayMap(
  bookings: BookingRecord[]
): Record<string, BookingRecord[]> {
  const map: Record<string, BookingRecord[]> = {};
  for (const booking of bookings) {
    if (!map[booking.preferredDate]) {
      map[booking.preferredDate] = [];
    }
    map[booking.preferredDate].push(booking);
  }
  for (const date of Object.keys(map)) {
    map[date].sort((a, b) => a.preferredTime.localeCompare(b.preferredTime));
  }
  return map;
}

export function getCalendarMonthDateRange(
  year: number,
  monthIndex: number
): { startIso: string; endIso: string } {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const month = String(monthIndex + 1).padStart(2, '0');
  return {
    startIso: `${year}-${month}-01`,
    endIso: `${year}-${month}-${String(daysInMonth).padStart(2, '0')}`,
  };
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatStatusPercent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 100);
}
