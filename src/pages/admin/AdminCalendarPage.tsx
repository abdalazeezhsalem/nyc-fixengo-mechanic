import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { bookingsService } from '../../services/bookingsService';
import { isRequestCanceled, normalizeApiError } from '../../services/api';
import {
  buildCalendarDayMap,
  formatShortDate,
  getCalendarMonthDateRange,
} from '../../utils/dashboardStats';
import { getLocalTodayIso } from '../../utils/bookingValidation';
import { StatusLabel } from '../../components/common/StatusLabel';
import { BookingDetailDrawer } from '../../components/admin/BookingDetailDrawer';
import type { BookingRecord, BookingUpdatePatch } from '../../types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminCalendarPage() {
  const [allBookings, setAllBookings] = useState<BookingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const loadedMonthKeyRef = useRef<string | null>(null);

  const todayIso = getLocalTodayIso();
  const [cursor, setCursor] = useState(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return new Date(y, m - 1, 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const fetchMonthBookings = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;
    const range = getCalendarMonthDateRange(year, month);

    setIsLoading(true);
    setError(null);
    try {
      const items = await bookingsService.listAll(
        {
          preferredDateAfter: range.startIso,
          preferredDateBefore: range.endIso,
        },
        { signal: controller.signal }
      );
      if (latestRequestIdRef.current !== requestId || controller.signal.aborted) return;
      loadedMonthKeyRef.current = monthKey;
      setAllBookings(items);
    } catch (err) {
      if (isRequestCanceled(err) || latestRequestIdRef.current !== requestId) return;
      // Keep displaying existing bookings when a refresh of the same month fails.
      if (loadedMonthKeyRef.current !== monthKey) {
        setAllBookings([]);
      }
      setError(normalizeApiError(err).message);
    } finally {
      if (latestRequestIdRef.current === requestId && !controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [year, month, monthKey]);

  useEffect(() => {
    void fetchMonthBookings();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchMonthBookings]);

  const updateBooking = useCallback(
    async (id: string, patch: BookingUpdatePatch): Promise<BookingRecord> => {
      const updated = await bookingsService.update(id, patch);
      await fetchMonthBookings();
      return updated;
    },
    [fetchMonthBookings]
  );

  const deleteBooking = useCallback(
    async (id: string): Promise<void> => {
      await bookingsService.remove(id);
      await fetchMonthBookings();
    },
    [fetchMonthBookings]
  );

  const dayMap = useMemo(() => buildCalendarDayMap(allBookings), [allBookings]);

  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDayOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(
      `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    );
  }

  const agenda = dayMap[selectedDate] ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Calendar
          </h2>
          <p className="text-sm text-[#B8C7DC] mt-1">
            Scheduled appointments grouped by preferred service date.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchMonthBookings()}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#10223D] border border-white/15 hover:border-[#FACC15] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh Month</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 border border-red-500/40 bg-red-950/40 text-sm text-red-200 flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchMonthBookings()}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#FACC15] text-[#0A1628] cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Grid */}
        <div className="lg:col-span-8 bg-[#10223D] border border-white/10">
          <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">{monthLabel}</h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="p-2 text-[#B8C7DC] hover:text-white border border-white/10 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const [y, m] = todayIso.split('-').map(Number);
                  setCursor(new Date(y, m - 1, 1));
                  setSelectedDate(todayIso);
                }}
                className="px-3 py-2 text-xs text-white border border-white/10 hover:border-[#FACC15] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="p-2 text-[#B8C7DC] hover:text-white border border-white/10 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-white/10 text-xs text-[#B8C7DC]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2.5 px-2 text-center font-medium">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-px bg-white/5">
            {cells.map((iso, idx) => {
              if (!iso) {
                return <div key={`empty-${idx}`} className="bg-[#0D1C33] min-h-[76px]" />;
              }
              const dayNum = Number(iso.split('-')[2]);
              const count = dayMap[iso]?.length ?? 0;
              const isSelected = iso === selectedDate;
              const isToday = iso === todayIso;

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`min-h-[76px] p-2 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#162E52] outline-1 outline-[#FACC15] z-10'
                      : 'bg-[#10223D] hover:bg-[#162E52]'
                  }`}
                >
                  <span
                    className={`font-mono tabular-nums text-xs ${
                      isToday
                        ? 'text-[#FACC15] font-semibold'
                        : isSelected
                          ? 'text-white font-semibold'
                          : 'text-[#B8C7DC]'
                    }`}
                  >
                    {dayNum}
                  </span>

                  {count > 0 && (
                    <span className="font-mono tabular-nums text-[11px] text-[#FACC15]">
                      {count} {count === 1 ? 'job' : 'jobs'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <section className="lg:col-span-4 bg-[#10223D] border border-white/10 p-5 sm:p-6">
          <p className="text-xs text-[#B8C7DC] mb-1">Selected Day</p>
          <h3 className="text-lg font-semibold text-white mb-5 font-mono tabular-nums">
            {formatShortDate(selectedDate)}
          </h3>

          {isLoading ? (
            <div className="space-y-3">
              <div className="h-16 bg-white/5 animate-pulse" />
              <div className="h-16 bg-white/5 animate-pulse" />
            </div>
          ) : agenda.length === 0 ? (
            <p className="text-sm text-[#B8C7DC] py-6 border-t border-white/10">
              No appointments scheduled for this day.
            </p>
          ) : (
            <div className="divide-y divide-white/10 border-t border-white/10">
              {agenda.map((booking) => (
                <button
                  key={booking.id}
                  type="button"
                  onClick={() => setSelectedBooking(booking)}
                  className="w-full text-left py-4 hover:bg-white/5 -mx-2 px-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono tabular-nums text-xs text-[#FACC15]">
                      {booking.preferredTime}
                    </span>
                    <StatusLabel status={booking.status} />
                  </div>
                  <p className="text-sm font-medium text-white">{booking.fullName}</p>
                  <p className="text-xs text-[#B8C7DC] mt-0.5 truncate">
                    {booking.requestedServiceName} · {booking.zipCode}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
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
