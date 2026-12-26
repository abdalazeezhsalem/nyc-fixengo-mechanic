import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  CUSTOMER_BOOKINGS_DEFAULT_PAGE_SIZE,
  bookingsService,
  isInvalidPagePaginationError,
} from '../services/bookingsService';
import { isRequestCanceled, normalizeApiError } from '../services/api';
import { USE_MOCK_API } from '../services/config';
import type { BookingRecord } from '../types';
import { StatusLabel } from '../components/common/StatusLabel';
import { EmptyState } from '../components/common/EmptyState';
import { formatShortDate } from '../utils/dashboardStats';

export function CustomerBookingsPage() {
  const { user, logout } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(CUSTOMER_BOOKINGS_DEFAULT_PAGE_SIZE);
  const [count, setCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasRetriedInvalidPageRef = useRef(false);

  const loadBookings = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;
    setIsLoading(true);
    setError(null);
    try {
      const response = await bookingsService.listMyBookings(page, pageSize, {
        signal: controller.signal,
      });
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
        setPage(Math.max(1, page - 1));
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
  }, [page, pageSize]);

  useEffect(() => {
    if (!USE_MOCK_API) {
      void loadBookings();
    } else {
      setIsLoading(false);
      setError('Customer booking history requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadBookings]);

  const displayName =
    user?.firstName || user?.lastName
      ? `${user.firstName} ${user.lastName}`.trim()
      : user?.email || 'Customer';

  return (
    <div className="min-h-screen bg-[#0A1628] text-white flex flex-col">
      <header className="h-16 bg-[#0A1628]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white whitespace-nowrap"
          >
            FixNGo
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/#testimonials"
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-medium text-white border border-white/15 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
            >
              Leave a Review
            </Link>
            <Link
              to="/book-now"
              className="hidden sm:inline-flex px-4 py-2 text-xs font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors whitespace-nowrap"
            >
              Book Now
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white border border-white/15 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#B8C7DC] hover:text-[#FACC15] mb-3 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Website</span>
            </Link>
            <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold text-white tracking-tight">
              My Bookings
            </h1>
            <p className="text-sm text-[#B8C7DC] mt-1">
              Signed in as <span className="text-white font-medium">{displayName}</span>
              {user?.email ? ` (${user.email})` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadBookings()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#10223D] border border-white/15 hover:border-[#FACC15] transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="p-5 border border-red-500/40 bg-red-950/40 text-sm text-red-200 flex items-center justify-between gap-4"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadBookings()}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#FACC15] text-[#0A1628] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!error && isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-[#10223D] border border-white/10 animate-pulse" />
            ))}
          </div>
        )}

        {!error && !isLoading && bookings.length === 0 && (
          <EmptyState
            icon={ClipboardList}
            title="No bookings yet"
            description="You have not submitted any service requests with this account yet."
          />
        )}

        {!error && !isLoading && bookings.length > 0 && (() => {
          const startIndex = (page - 1) * pageSize + 1;
          const endIndex = startIndex + bookings.length - 1;
          return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#B8C7DC] font-mono tabular-nums">
                <span>
                  {count} total booking{count === 1 ? '' : 's'}
                </span>
                <span>
                  Showing {startIndex}–{endIndex} of {count}
                </span>
              </div>

              {bookings.map((booking) => (
                <article
                  key={booking.id}
                  className="bg-[#10223D] border border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-5"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs text-[#FACC15]">{booking.referenceCode}</span>
                      <StatusLabel status={booking.status} />
                    </div>
                    <h2 className="text-lg font-semibold text-white">
                      {booking.requestedServiceName}
                    </h2>
                    <p className="text-sm text-[#DCE6F2]">
                      {booking.vehicleYear} {booking.vehicleMake} {booking.vehicleModel}
                    </p>
                    {booking.problemDescription && (
                      <p className="text-xs text-[#B8C7DC] leading-relaxed max-w-2xl">
                        {booking.problemDescription}
                      </p>
                    )}
                    <p className="text-xs text-[#B8C7DC]">
                      {booking.serviceAddress} ({booking.zipCode})
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0 space-y-1 text-xs text-[#B8C7DC]">
                    <p className="inline-flex items-center gap-1.5 font-mono tabular-nums text-white">
                      <Calendar className="h-3.5 w-3.5 text-[#FACC15]" aria-hidden="true" />
                      <span>{formatShortDate(booking.preferredDate)}</span>
                    </p>
                    <p className="font-mono tabular-nums">{booking.preferredTime}</p>
                  </div>
                </article>
              ))}

              {totalPages > 1 && (
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10 text-xs text-[#B8C7DC] font-mono tabular-nums">
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        hasRetriedInvalidPageRef.current = false;
                        setPage((p) => Math.max(1, p - 1));
                      }}
                      disabled={isLoading || !hasPrevious}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-sans font-medium text-white bg-[#10223D] border border-white/15 hover:border-[#FACC15] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-white/15 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        hasRetriedInvalidPageRef.current = false;
                        setPage((p) => Math.min(totalPages, p + 1));
                      }}
                      disabled={isLoading || !hasNext}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-sans font-medium text-white bg-[#10223D] border border-white/15 hover:border-[#FACC15] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-white/15 transition-colors cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </main>
    </div>
  );
}
