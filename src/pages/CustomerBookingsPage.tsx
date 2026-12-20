import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, ClipboardList, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookingsService } from '../services/bookingsService';
import { normalizeApiError } from '../services/api';
import { USE_MOCK_API } from '../services/config';
import type { BookingRecord } from '../types';
import { StatusLabel } from '../components/common/StatusLabel';
import { EmptyState } from '../components/common/EmptyState';
import { formatShortDate } from '../utils/dashboardStats';

export function CustomerBookingsPage() {
  const { user, logout } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await bookingsService.listMyBookings();
      setBookings(list);
    } catch (err) {
      setBookings([]);
      setError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!USE_MOCK_API) {
      void loadBookings();
    } else {
      setIsLoading(false);
      setError('Customer booking history requires live Django API mode (VITE_USE_MOCK_API=false).');
    }
  }, [loadBookings]);

  const displayName =
    user?.firstName || user?.lastName
      ? `${user.firstName} ${user.lastName}`.trim()
      : user?.email || 'Customer';

  return (
    <div className="min-h-screen bg-[#111111] text-white flex flex-col">
      <header className="h-16 bg-[#111111]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white whitespace-nowrap"
          >
            NYC MOBILE MECHANIC
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/#booking"
              className="hidden sm:inline-flex px-4 py-2 text-xs font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] transition-colors whitespace-nowrap"
            >
              Book Service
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
              className="inline-flex items-center gap-1.5 text-xs text-[#A3A3A3] hover:text-[#FACC15] mb-3 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Website</span>
            </Link>
            <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold text-white tracking-tight">
              My Bookings
            </h1>
            <p className="text-sm text-[#A3A3A3] mt-1">
              Signed in as <span className="text-white font-medium">{displayName}</span>
              {user?.email ? ` (${user.email})` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadBookings()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1C1C1C] border border-white/15 hover:border-[#FACC15] transition-colors cursor-pointer self-start sm:self-auto"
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
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#FACC15] text-[#111111] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!error && isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-[#1C1C1C] border border-white/10 animate-pulse" />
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

        {!error && !isLoading && bookings.length > 0 && (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <article
                key={booking.id}
                className="bg-[#1C1C1C] border border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-5"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs text-[#FACC15]">{booking.referenceCode}</span>
                    <StatusLabel status={booking.status} />
                  </div>
                  <h2 className="text-lg font-semibold text-white">
                    {booking.requestedServiceName}
                  </h2>
                  <p className="text-sm text-[#D4D4D4]">
                    {booking.vehicleYear} {booking.vehicleMake} {booking.vehicleModel}
                  </p>
                  {booking.problemDescription && (
                    <p className="text-xs text-[#A3A3A3] leading-relaxed max-w-2xl">
                      {booking.problemDescription}
                    </p>
                  )}
                  <p className="text-xs text-[#A3A3A3]">
                    {booking.serviceAddress} ({booking.zipCode})
                  </p>
                </div>

                <div className="sm:text-right shrink-0 space-y-1 text-xs text-[#A3A3A3]">
                  <p className="inline-flex items-center gap-1.5 font-mono tabular-nums text-white">
                    <Calendar className="h-3.5 w-3.5 text-[#FACC15]" aria-hidden="true" />
                    <span>{formatShortDate(booking.preferredDate)}</span>
                  </p>
                  <p className="font-mono tabular-nums">{booking.preferredTime}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
