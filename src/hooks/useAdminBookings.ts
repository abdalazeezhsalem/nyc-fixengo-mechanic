import { useCallback, useEffect, useState } from 'react';
import { bookingsService } from '../services/bookingsService';
import { normalizeApiError } from '../services/api';
import type { BookingFilters, BookingRecord, BookingStatus, DashboardStats } from '../types';
import { computeDashboardStats } from '../utils/dashboardStats';

export function useAdminBookings(initialFilters: BookingFilters = { status: 'ALL', search: '' }) {
  const [allBookings, setAllBookings] = useState<BookingRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalBookings: 0,
    pendingBookings: 0,
    confirmedBookings: 0,
    completedJobs: 0,
    onTheWayBookings: 0,
    inProgressBookings: 0,
    cancelledBookings: 0,
  });
  const [filters, setFilters] = useState<BookingFilters>(initialFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (activeFilters: BookingFilters) => {
    setIsLoading(true);
    setError(null);
    try {
      const [filtered, fullList] = await Promise.all([
        bookingsService.list(activeFilters),
        bookingsService.list({}),
      ]);
      setBookings(filtered);
      setAllBookings(fullList);
      setStats(computeDashboardStats(fullList));
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData(filters);
  }, [fetchData, filters]);

  const updateBooking = useCallback(
    async (
      id: string,
      patch: Partial<Pick<BookingRecord, 'status' | 'adminNotes' | 'preferredDate' | 'preferredTime'>>
    ) => {
      const updated = await bookingsService.update(id, patch);
      setAllBookings((prev) => {
        const next = prev.map((b) => (b.id === id ? updated : b));
        setStats(computeDashboardStats(next));
        return next;
      });
      setBookings((prev) => {
        const replaced = prev.map((b) => (b.id === id ? updated : b));
        if (filters.status && filters.status !== 'ALL' && patch.status && patch.status !== filters.status) {
          return replaced.filter((b) => b.id !== id);
        }
        return replaced;
      });
      return updated;
    },
    [filters.status]
  );

  const deleteBooking = useCallback(async (id: string) => {
    await bookingsService.remove(id);
    setAllBookings((prev) => {
      const next = prev.filter((b) => b.id !== id);
      setStats(computeDashboardStats(next));
      return next;
    });
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const setStatusFilter = useCallback((status: BookingStatus | 'ALL') => {
    setFilters((prev) => ({ ...prev, status }));
  }, []);

  const setSearch = useCallback((search: string) => {
    setFilters((prev) => ({ ...prev, search }));
  }, []);

  const refresh = useCallback(() => {
    return fetchData(filters);
  }, [fetchData, filters]);

  return {
    allBookings,
    bookings,
    stats,
    filters,
    isLoading,
    error,
    setStatusFilter,
    setSearch,
    updateBooking,
    deleteBooking,
    refresh,
  };
}
