import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { bookingsService } from '../services/bookingsService';
import { normalizeApiError } from '../services/api';
import type {
  BookingFilters,
  BookingRecord,
  BookingStatus,
  BookingUpdatePatch,
} from '../types';
import { computeDashboardStats, filterBookings } from '../utils/dashboardStats';

export function useAdminBookings(
  initialFilters: BookingFilters = { status: 'ALL', search: '', preferredDate: '' }
) {
  const [allBookings, setAllBookings] = useState<BookingRecord[]>([]);
  const [statusFilter, setStatusFilterState] = useState<BookingStatus | 'ALL'>(
    initialFilters.status ?? 'ALL'
  );
  const [searchInput, setSearchInput] = useState<string>(initialFilters.search ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState<string>(initialFilters.search ?? '');
  const [preferredDate, setPreferredDateState] = useState<string>(
    initialFilters.preferredDate ?? ''
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequestIdRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput]);

  const fetchData = useCallback(async () => {
    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;
    setIsLoading(true);
    setError(null);
    try {
      const list = await bookingsService.list({});
      if (latestRequestIdRef.current !== requestId) return;
      setAllBookings(list);
    } catch (err) {
      if (latestRequestIdRef.current !== requestId) return;
      setAllBookings([]);
      setError(normalizeApiError(err).message);
    } finally {
      if (latestRequestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const filters: BookingFilters = useMemo(
    () => ({
      status: statusFilter,
      search: searchInput,
      preferredDate,
    }),
    [statusFilter, searchInput, preferredDate]
  );

  const bookings = useMemo(
    () =>
      filterBookings(allBookings, {
        status: statusFilter,
        search: debouncedSearch,
        preferredDate,
      }),
    [allBookings, statusFilter, debouncedSearch, preferredDate]
  );

  const stats = useMemo(() => computeDashboardStats(allBookings), [allBookings]);

  const updateBooking = useCallback(
    async (id: string, patch: BookingUpdatePatch): Promise<BookingRecord> => {
      const updated = await bookingsService.update(id, patch);
      await fetchData();
      return updated;
    },
    [fetchData]
  );

  const deleteBooking = useCallback(
    async (id: string): Promise<void> => {
      await bookingsService.remove(id);
      await fetchData();
    },
    [fetchData]
  );

  const setStatusFilter = useCallback((status: BookingStatus | 'ALL') => {
    setStatusFilterState(status);
  }, []);

  const setSearch = useCallback((search: string) => {
    setSearchInput(search);
  }, []);

  const setPreferredDate = useCallback((nextDate: string) => {
    setPreferredDateState(nextDate);
  }, []);

  const resetFilters = useCallback(() => {
    setStatusFilterState('ALL');
    setSearchInput('');
    setDebouncedSearch('');
    setPreferredDateState('');
  }, []);

  const refresh = useCallback(() => fetchData(), [fetchData]);

  return {
    allBookings,
    bookings,
    stats,
    filters,
    isLoading,
    error,
    setStatusFilter,
    setSearch,
    setPreferredDate,
    resetFilters,
    updateBooking,
    deleteBooking,
    refresh,
  };
}
