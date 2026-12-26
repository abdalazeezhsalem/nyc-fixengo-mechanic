import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { bookingsService } from '../../services/bookingsService';
import { normalizeApiError } from '../../services/api';
import { ALL_BOOKING_STATUSES, BOOKING_STATUS_LABELS, BookingStatus } from '../../types';
import type { BookingRecord, BookingUpdatePatch, DashboardStats } from '../../types';
import { StatusLabel, getStatusBarClass } from '../../components/common/StatusLabel';
import { BookingDetailDrawer } from '../../components/admin/BookingDetailDrawer';
import { formatShortDate, formatStatusPercent } from '../../utils/dashboardStats';

const EMPTY_STATS: DashboardStats = {
  totalBookings: 0,
  pendingBookings: 0,
  confirmedBookings: 0,
  onTheWayBookings: 0,
  inProgressBookings: 0,
  completedJobs: 0,
  cancelledBookings: 0,
};

export function AdminOverviewPage() {
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [recentBookings, setRecentBookings] = useState<BookingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const latestRequestIdRef = useRef(0);

  const fetchOverview = useCallback(async () => {
    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;
    setIsLoading(true);
    setError(null);
    try {
      const [nextStats, recentPage] = await Promise.all([
        bookingsService.stats(),
        bookingsService.list({ page: 1, pageSize: 6 }),
      ]);
      if (latestRequestIdRef.current !== requestId) return;
      setStats(nextStats);
      setRecentBookings(recentPage.results);
    } catch (err) {
      if (latestRequestIdRef.current !== requestId) return;
      setStats(EMPTY_STATS);
      setRecentBookings([]);
      setError(normalizeApiError(err).message);
    } finally {
      if (latestRequestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  const refresh = useCallback(() => fetchOverview(), [fetchOverview]);

  const updateBooking = useCallback(
    async (id: string, patch: BookingUpdatePatch): Promise<BookingRecord> => {
      const updated = await bookingsService.update(id, patch);
      await fetchOverview();
      return updated;
    },
    [fetchOverview]
  );

  const deleteBooking = useCallback(
    async (id: string): Promise<void> => {
      await bookingsService.remove(id);
      await fetchOverview();
    },
    [fetchOverview]
  );

  const statCards = [
    { label: 'Total Bookings', value: stats.totalBookings, accent: false },
    { label: 'Pending Bookings', value: stats.pendingBookings, accent: true },
    { label: 'Confirmed Bookings', value: stats.confirmedBookings, accent: false },
    { label: 'Completed Jobs', value: stats.completedJobs, accent: false },
  ];

  const statusBreakdown: { status: BookingStatus; count: number }[] = [
    { status: BookingStatus.PENDING, count: stats.pendingBookings },
    { status: BookingStatus.CONFIRMED, count: stats.confirmedBookings },
    { status: BookingStatus.ON_THE_WAY, count: stats.onTheWayBookings },
    { status: BookingStatus.IN_PROGRESS, count: stats.inProgressBookings },
    { status: BookingStatus.COMPLETED, count: stats.completedJobs },
    { status: BookingStatus.CANCELLED, count: stats.cancelledBookings },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Operations Overview
          </h2>
          <p className="text-sm text-[#B8C7DC] mt-1">
            Authoritative counts (<span className="font-mono">GET /api/bookings/stats/</span>) and
            latest requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#10223D] border border-white/15 hover:border-[#FACC15] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="p-4 border border-red-500/40 bg-red-950/40 text-sm text-red-200 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="text-xs font-semibold text-white underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Required KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 border border-white/10">
        {statCards.map((card) => (
          <div key={card.label} className="bg-[#10223D] p-5 sm:p-6">
            <p className="text-xs text-[#B8C7DC] mb-3">{card.label}</p>
            {isLoading ? (
              <div className="h-9 w-16 bg-white/10 animate-pulse" />
            ) : (
              <p
                className={`font-mono tabular-nums text-3xl sm:text-4xl font-semibold ${
                  card.accent ? 'text-[#FACC15]' : 'text-white'
                }`}
              >
                {card.value}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Status Distribution + Recent Bookings */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 xl:col-span-3 bg-[#10223D] border border-white/10 p-5">
          <h3 className="text-sm font-semibold text-white mb-5">Booking Status Breakdown</h3>
          <div className="space-y-4">
            {statusBreakdown.map(({ status, count }) => {
              const pct = formatStatusPercent(count, stats.totalBookings);
              return (
                <div key={status}>
                  <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                    <StatusLabel status={status} />
                    <span className="font-mono tabular-nums text-[#B8C7DC] shrink-0">
                      {count} · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#0A1628] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${getStatusBarClass(status)}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-8 xl:col-span-9 bg-[#10223D] border border-white/10 min-w-0">
          <div className="p-5 border-b border-white/10 flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-white">Recent Booking Requests</h3>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FACC15] hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Manage All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#B8C7DC]">
                  <th className="py-3 px-4 font-medium">Reference</th>
                  <th className="py-3 px-4 font-medium">Customer &amp; Service</th>
                  <th className="py-3 px-4 font-medium">Schedule</th>
                  <th className="py-3 px-4 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {isLoading
                  ? Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={4} className="py-3.5 px-4">
                          <div className="h-5 bg-white/5 animate-pulse" />
                        </td>
                      </tr>
                    ))
                  : recentBookings.map((booking) => (
                      <tr
                        key={booking.id}
                        onClick={() => setSelectedBooking(booking)}
                        className="hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#FACC15] whitespace-nowrap align-top">
                          {booking.referenceCode}
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-white font-medium leading-snug">{booking.fullName}</p>
                          <p className="text-xs text-[#B8C7DC] mt-0.5 truncate max-w-[260px]">
                            {booking.requestedServiceName}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#B8C7DC] whitespace-nowrap">
                          {formatShortDate(booking.preferredDate)} · {booking.preferredTime}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <StatusLabel status={booking.status} />
                        </td>
                      </tr>
                    ))}
                {!isLoading && recentBookings.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 px-4 text-center text-sm text-[#B8C7DC]">
                      No bookings yet. Submit a request on the customer website to test the flow.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Quick API Status Legend */}
      <div className="text-xs text-[#B8C7DC] border-t border-white/10 pt-5 flex flex-wrap gap-x-6 gap-y-2">
        <span>Supported booking statuses:</span>
        {ALL_BOOKING_STATUSES.map((st) => (
          <span key={st} className="text-white/80">
            {BOOKING_STATUS_LABELS[st]}
          </span>
        ))}
      </div>

      <BookingDetailDrawer
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onUpdate={async (id, patch) => {
          const updated = await updateBooking(id, patch);
          setSelectedBooking(updated);
        }}
        onDelete={async (id) => {
          await deleteBooking(id);
          setSelectedBooking(null);
        }}
      />
    </div>
  );
}
