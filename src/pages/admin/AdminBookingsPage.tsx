import { useState } from 'react';
import { Search, RefreshCw, ClipboardList, ChevronLeft, ChevronRight } from 'lucide-react';
import { canNavigatePage, useAdminBookings } from '../../hooks/useAdminBookings';
import { ALL_BOOKING_STATUSES, BOOKING_STATUS_LABELS } from '../../types';
import type { BookingRecord, BookingStatus } from '../../types';
import { StatusLabel } from '../../components/common/StatusLabel';
import { EmptyState } from '../../components/common/EmptyState';
import { BookingDetailDrawer } from '../../components/admin/BookingDetailDrawer';
import { formatShortDate } from '../../utils/dashboardStats';

export function AdminBookingsPage() {
  const {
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
  } = useAdminBookings();
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);

  const statusTabs: (BookingStatus | 'ALL')[] = ['ALL', ...ALL_BOOKING_STATUSES];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Bookings
          </h2>
          <p className="text-sm text-[#B8C7DC] mt-1">
            Filter, inspect, and update job statuses (
            <span className="font-mono">GET /api/bookings/ · PATCH /api/bookings/&lt;id&gt;/</span>).
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#10223D] border border-white/15 hover:border-[#FACC15] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh List</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-[#10223D] border border-white/10 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="h-4 w-4 text-[#B8C7DC] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search ?? ''}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, vehicle, ZIP..."
              aria-label="Search bookings"
              className="w-full bg-[#0A1628] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-preferred-date" className="sr-only">
              Filter by preferred date
            </label>
            <input
              id="filter-preferred-date"
              type="date"
              value={filters.preferredDate ?? ''}
              onChange={(e) => setPreferredDate(e.target.value)}
              aria-label="Filter by preferred date"
              className="bg-[#0A1628] border border-white/15 px-3.5 py-2.5 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-[#FACC15]"
            />
            {(filters.preferredDate ||
              filters.search ||
              (filters.status && filters.status !== 'ALL')) && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-2.5 text-xs text-[#B8C7DC] hover:text-white border border-white/15 cursor-pointer whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div
          className="flex flex-wrap gap-1 border-t border-white/10 pt-3"
          role="tablist"
          aria-label="Filter bookings by status"
        >
          {statusTabs.map((tab) => {
            const active = (filters.status ?? 'ALL') === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#FACC15] text-[#0A1628]'
                    : 'text-[#B8C7DC] hover:text-white hover:bg-white/5'
                }`}
              >
                {tab === 'ALL' ? 'All Bookings' : BOOKING_STATUS_LABELS[tab]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="p-5 border border-red-500/40 bg-red-950/40 text-sm text-red-200 flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#FACC15] text-[#0A1628] cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      {!error && (isLoading || bookings.length > 0) ? (
        <div className="bg-[#10223D] border border-white/10">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#B8C7DC]">
                  <th className="py-3.5 px-5 font-medium">Reference</th>
                  <th className="py-3.5 px-5 font-medium">Customer</th>
                  <th className="py-3.5 px-5 font-medium">Vehicle</th>
                  <th className="py-3.5 px-5 font-medium">Service</th>
                  <th className="py-3.5 px-5 font-medium">ZIP</th>
                  <th className="py-3.5 px-5 font-medium">Preferred</th>
                  <th className="py-3.5 px-5 font-medium">Status</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {isLoading
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={8} className="py-3.5 px-5">
                          <div className="h-5 bg-white/5 animate-pulse" />
                        </td>
                      </tr>
                    ))
                  : bookings.map((booking) => (
                      <tr key={booking.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#FACC15] whitespace-nowrap">
                          {booking.referenceCode}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="text-white font-medium">{booking.fullName}</p>
                          <p className="text-xs text-[#B8C7DC] font-mono tabular-nums">
                            {booking.phoneNumber}
                          </p>
                        </td>
                        <td className="py-3.5 px-5 text-[#DCE6F2] whitespace-nowrap">
                          {booking.vehicleYear} {booking.vehicleMake} {booking.vehicleModel}
                        </td>
                        <td className="py-3.5 px-5 text-[#B8C7DC] max-w-[180px] truncate">
                          {booking.requestedServiceName}
                        </td>
                        <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#B8C7DC]">
                          {booking.zipCode}
                        </td>
                        <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#B8C7DC] whitespace-nowrap">
                          {formatShortDate(booking.preferredDate)} · {booking.preferredTime}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <StatusLabel status={booking.status} />
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(booking)}
                            className="text-xs font-medium text-[#FACC15] hover:text-white cursor-pointer"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {!isLoading && bookings.length > 0 && (() => {
            const startIndex = (page - 1) * pageSize + 1;
            const endIndex = startIndex + bookings.length - 1;
            return (
              <div className="px-5 py-3.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#B8C7DC] font-mono tabular-nums">
                <span>
                  Showing {startIndex}–{endIndex} of {count} booking
                  {count === 1 ? '' : 's'}
                </span>

                <div className="flex items-center gap-2">
                  <span className="mr-1">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage(page - 1)}
                    disabled={
                      !canNavigatePage({
                        isLoading,
                        isSearchPending,
                        hasTarget: hasPrevious,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-sans font-medium text-white bg-[#0A1628] border border-white/15 hover:border-[#FACC15] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-white/15 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage(page + 1)}
                    disabled={
                      !canNavigatePage({
                        isLoading,
                        isSearchPending,
                        hasTarget: hasNext,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-sans font-medium text-white bg-[#0A1628] border border-white/15 hover:border-[#FACC15] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-white/15 transition-colors cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        !error && (
          <EmptyState
            icon={ClipboardList}
            title="No matching bookings"
            description="No bookings match your current status filter, preferred date, or search query."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        )
      )}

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
