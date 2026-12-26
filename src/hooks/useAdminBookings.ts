import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ADMIN_BOOKINGS_DEFAULT_PAGE_SIZE,
  bookingsService,
  isInvalidPagePaginationError,
} from '../services/bookingsService';
import { isRequestCanceled, normalizeApiError } from '../services/api';
import type {
  BookingFilters,
  BookingRecord,
  BookingStatus,
  BookingUpdatePatch,
} from '../types';

export function resolvePageAfterDelete(
  currentPage: number,
  currentResultsLength: number
): number {
  if (currentResultsLength <= 1 && currentPage > 1) {
    return currentPage - 1;
  }
  return currentPage;
}

export function canNavigatePage(params: {
  isLoading: boolean;
  isSearchPending: boolean;
  hasTarget: boolean;
}): boolean {
  return !params.isLoading && !params.isSearchPending && params.hasTarget;
}

export function useAdminBookings(
  initialFilters: BookingFilters = { status: 'ALL', search: '', preferredDate: '' }
) {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [statusFilter, setStatusFilterState] = useState<BookingStatus | 'ALL'>(
    initialFilters.status ?? 'ALL'
  );
  const [searchInput, setSearchInput] = useState<string>(initialFilters.search ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState<string>(initialFilters.search ?? '');
  const [preferredDate, setPreferredDateState] = useState<string>(
    initialFilters.preferredDate ?? ''
  );
  const [page, setPageState] = useState<number>(Math.max(1, initialFilters.page ?? 1));
  const [pageSize] = useState<number>(
    Math.min(100, Math.max(1, initialFilters.pageSize ?? ADMIN_BOOKINGS_DEFAULT_PAGE_SIZE))
  );
  const [count, setCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [hasNext, setHasNext] = useState<boolean>(false);
  const [hasPrevious, setHasPrevious] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasRetriedInvalidPageRef = useRef(false);

  const isSearchPending = searchInput !== debouncedSearch;

  useEffect(() => {
    if (searchInput === debouncedSearch) return;
    const timer = window.setTimeout(() => {
      hasRetriedInvalidPageRef.current = false;
      setDebouncedSearch(searchInput);
      setPageState(1);
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, debouncedSearch]);

  const fetchData = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;
    setIsLoading(true);
    setError(null);
    try {
      const response = await bookingsService.list(
        {
          status: statusFilter,
          search: debouncedSearch,
          preferredDate,
          page,
          pageSize,
        },
        { signal: controller.signal }
      );
      if (latestRequestIdRef.current !== requestId || controller.signal.aborted) return;
      hasRetriedInvalidPageRef.current = false;
      setBookings(response.results);
      setCount(response.count);
      setTotalPages(response.totalPages);
      setHasNext(response.hasNext);
      setHasPrevious(response.hasPrevious);
    } catch (err) {
      if (isRequestCanceled(err) || latestRequestIdRef.current !== requestId) return;
      if (!hasRetriedInvalidPageRef.current && isInvalidPagePaginationError(err, page)) {
        hasRetriedInvalidPageRef.current = true;
        setPageState(Math.max(1, page - 1));
        return;
      }
      setBookings([]);
      setCount(0);
      setTotalPages(1);
      setHasNext(false);
      setHasPrevious(false);
      setError(normalizeApiError(err).message);
    } finally {
      if (latestRequestIdRef.current === requestId && !controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [statusFilter, debouncedSearch, preferredDate, page, pageSize]);

  useEffect(() => {
    void fetchData();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchData]);

  const filters: BookingFilters = useMemo(
    () => ({
      status: statusFilter,
      search: searchInput,
      preferredDate,
      page,
      pageSize,
    }),
    [statusFilter, searchInput, preferredDate, page, pageSize]
  );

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
      hasRetriedInvalidPageRef.current = false;
      const nextPage = resolvePageAfterDelete(page, bookings.length);
      if (nextPage !== page) {
        setPageState(nextPage);
        return;
      }
      await fetchData();
    },
    [fetchData, page, bookings.length]
  );

  const setStatusFilter = useCallback((status: BookingStatus | 'ALL') => {
    hasRetriedInvalidPageRef.current = false;
    setStatusFilterState(status);
    setPageState(1);
  }, []);

  const setSearch = useCallback((search: string) => {
    setSearchInput(search);
  }, []);

  const setPreferredDate = useCallback((nextDate: string) => {
    hasRetriedInvalidPageRef.current = false;
    setPreferredDateState(nextDate);
    setPageState(1);
  }, []);

  const setPage = useCallback(
    (nextPage: number) => {
      if (isSearchPending) return;
      hasRetriedInvalidPageRef.current = false;
      setPageState(Math.max(1, Math.floor(nextPage)));
    },
    [isSearchPending]
  );

  const resetFilters = useCallback(() => {
    hasRetriedInvalidPageRef.current = false;
    setStatusFilterState('ALL');
    setSearchInput('');
    setDebouncedSearch('');
    setPreferredDateState('');
    setPageState(1);
  }, []);

  const refresh = useCallback(() => {
    hasRetriedInvalidPageRef.current = false;
    return fetchData();
  }, [fetchData]);

  return {
    bookings,
    filters,
    page,
    pageSize,
    count,
    totalPages,
    hasNext,
    hasPrevious,
    isLoading,
    isSearchPending,
    error,
    setStatusFilter,
    setSearch,
    setPreferredDate,
    setPage,
    resetFilters,
    updateBooking,
    deleteBooking,
    refresh,
  };
}
