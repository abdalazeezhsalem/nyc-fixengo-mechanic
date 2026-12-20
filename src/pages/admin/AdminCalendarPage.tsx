import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAdminBookings } from '../../hooks/useAdminBookings';
import { buildCalendarDayMap, formatShortDate } from '../../utils/dashboardStats';
import { getLocalTodayIso } from '../../utils/bookingValidation';
import { StatusLabel } from '../../components/common/StatusLabel';
import { BookingDetailDrawer } from '../../components/admin/BookingDetailDrawer';
import type { BookingRecord } from '../../types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminCalendarPage() {
  const { allBookings, isLoading, updateBooking, deleteBooking } = useAdminBookings();
  const todayIso = getLocalTodayIso();
  const [cursor, setCursor] = useState(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return new Date(y, m - 1, 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);

  const dayMap = useMemo(() => buildCalendarDayMap(allBookings), [allBookings]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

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
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Calendar
        </h2>
        <p className="text-sm text-[#A3A3A3] mt-1">
          Scheduled appointments grouped by preferred service date.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Grid */}
        <div className="lg:col-span-8 bg-[#1C1C1C] border border-white/10">
          <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">{monthLabel}</h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="p-2 text-[#A3A3A3] hover:text-white border border-white/10 cursor-pointer"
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
                className="p-2 text-[#A3A3A3] hover:text-white border border-white/10 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-white/10 text-xs text-[#A3A3A3]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2.5 px-2 text-center font-medium">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-px bg-white/5">
            {cells.map((iso, idx) => {
              if (!iso) {
                return <div key={`empty-${idx}`} className="bg-[#151515] min-h-[76px]" />;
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
                      ? 'bg-[#262626] outline-1 outline-[#FACC15] z-10'
                      : 'bg-[#1C1C1C] hover:bg-[#232323]'
                  }`}
                >
                  <span
                    className={`font-mono tabular-nums text-xs ${
                      isToday
                        ? 'text-[#FACC15] font-semibold'
                        : isSelected
                          ? 'text-white font-semibold'
                          : 'text-[#A3A3A3]'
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
        <section className="lg:col-span-4 bg-[#1C1C1C] border border-white/10 p-5 sm:p-6">
          <p className="text-xs text-[#A3A3A3] mb-1">Selected Day</p>
          <h3 className="text-lg font-semibold text-white mb-5 font-mono tabular-nums">
            {formatShortDate(selectedDate)}
          </h3>

          {isLoading ? (
            <div className="space-y-3">
              <div className="h-16 bg-white/5 animate-pulse" />
              <div className="h-16 bg-white/5 animate-pulse" />
            </div>
          ) : agenda.length === 0 ? (
            <p className="text-sm text-[#A3A3A3] py-6 border-t border-white/10">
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
                  <p className="text-xs text-[#A3A3A3] mt-0.5 truncate">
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
