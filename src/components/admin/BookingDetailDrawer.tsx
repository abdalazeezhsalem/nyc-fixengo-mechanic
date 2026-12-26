import { useEffect, useState } from 'react';
import { X, Phone, MapPin, Car, Calendar, Trash2, Loader2 } from 'lucide-react';
import {
  BOOKING_STATUS_LABELS,
  BookingStatus,
  getAllowedNextStatuses,
} from '../../types';
import type { BookingRecord, BookingUpdatePatch } from '../../types';
import { StatusLabel } from '../common/StatusLabel';
import { formatShortDate } from '../../utils/dashboardStats';
import { normalizeApiError } from '../../services/api';

interface BookingDetailDrawerProps {
  booking: BookingRecord | null;
  onClose: () => void;
  onUpdate: (id: string, patch: BookingUpdatePatch) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function BookingDetailDrawer({
  booking,
  onClose,
  onUpdate,
  onDelete,
}: BookingDetailDrawerProps) {
  const [status, setStatus] = useState<BookingStatus>(booking?.status ?? BookingStatus.PENDING);
  const [notes, setNotes] = useState(booking?.adminNotes ?? '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (booking) {
      setStatus(booking.status);
      setNotes(booking.adminNotes ?? '');
      setConfirmDelete(false);
      setFeedback(null);
    }
    // Reset local drawer form whenever the selected booking changes or its status advances.
  }, [booking?.id, booking?.status, booking?.adminNotes]);

  if (!booking) return null;

  const allowedNext = getAllowedNextStatuses(booking.status);
  const selectableStatuses: BookingStatus[] = [booking.status, ...allowedNext];
  const isTerminal = allowedNext.length === 0;
  const currentNotes = booking.adminNotes ?? '';
  const hasChanges = status !== booking.status || notes !== currentNotes;

  const handleSave = async () => {
    const patch: BookingUpdatePatch = {};
    if (status !== booking.status) {
      patch.status = status;
    }
    if (notes !== currentNotes) {
      patch.adminNotes = notes;
    }
    if (Object.keys(patch).length === 0) {
      setFeedback({ kind: 'success', text: 'No changes to save.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await onUpdate(booking.id, patch);
      setFeedback({ kind: 'success', text: 'Booking updated.' });
    } catch (err) {
      setFeedback({ kind: 'error', text: normalizeApiError(err).message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setFeedback(null);
    try {
      await onDelete(booking.id);
      onClose();
    } catch (err) {
      setFeedback({ kind: 'error', text: normalizeApiError(err).message });
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-booking-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-lg bg-[#10223D] border-l border-white/10 h-full overflow-y-auto p-6 sm:p-7 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10 mb-6">
            <div>
              <p className="font-mono text-xs text-[#FACC15] mb-1">
                {booking.referenceCode}
                {booking.isSampleRecord ? ' · Sample Record' : ''}
              </p>
              <h2 id="drawer-booking-title" className="text-xl font-semibold text-white">
                {booking.fullName}
              </h2>
              <div className="mt-2">
                <StatusLabel status={booking.status} />
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking details"
              className="p-2 text-[#B8C7DC] hover:text-white border border-white/15 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-5 text-sm mb-8">
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-[#FACC15] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC]">Phone</p>
                <a
                  href={`tel:${booking.phoneNumber}`}
                  className="font-mono tabular-nums text-white hover:text-[#FACC15]"
                >
                  {booking.phoneNumber}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Car className="h-4 w-4 text-[#FACC15] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC]">Vehicle &amp; Service</p>
                <p className="text-white font-medium">
                  {booking.vehicleYear} {booking.vehicleMake} {booking.vehicleModel}
                </p>
                <p className="text-[#B8C7DC] text-xs mt-0.5">{booking.requestedServiceName}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-[#FACC15] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC]">Service Location</p>
                <p className="text-white">
                  {booking.serviceAddress} ·{' '}
                  <span className="font-mono tabular-nums">{booking.zipCode}</span>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="h-4 w-4 text-[#FACC15] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC]">Preferred Window</p>
                <p className="text-white font-mono tabular-nums">
                  {formatShortDate(booking.preferredDate)} · {booking.preferredTime}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10">
              <p className="text-xs text-[#B8C7DC] mb-1.5">Customer Problem Description</p>
              <p className="text-sm text-[#DCE6F2] leading-relaxed bg-[#0A1628] border border-white/10 p-3.5">
                {booking.problemDescription}
              </p>
            </div>

            {/* Editable Admin Controls */}
            <div className="pt-4 border-t border-white/10 space-y-4">
              <div>
                <label
                  htmlFor="admin-booking-status"
                  className="block text-xs font-medium text-white mb-1.5"
                >
                  Update Booking Status
                </label>
                <select
                  id="admin-booking-status"
                  value={status}
                  disabled={isTerminal}
                  onChange={(e) => setStatus(e.target.value as BookingStatus)}
                  className="w-full bg-[#0A1628] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FACC15] disabled:opacity-60"
                >
                  {selectableStatuses.map((st) => (
                    <option key={st} value={st}>
                      {BOOKING_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
                {isTerminal && (
                  <p className="mt-1.5 text-xs text-[#B8C7DC]">
                    This booking is in a terminal state and cannot transition further.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-booking-notes"
                  className="block text-xs font-medium text-white mb-1.5"
                >
                  Internal Mechanic Notes
                </label>
                <textarea
                  id="admin-booking-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Parts needed, parking instructions, quote notes..."
                  className="w-full bg-[#0A1628] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15]"
                />
              </div>

              {feedback && (
                <p
                  className={`text-xs ${
                    feedback.kind === 'error' ? 'text-red-400' : 'text-[#FACC15]'
                  }`}
                  role={feedback.kind === 'error' ? 'alert' : 'status'}
                >
                  {feedback.text}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="px-3 py-2 text-xs font-semibold bg-red-600 text-white hover:bg-red-500 cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-2 text-xs text-[#B8C7DC] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Record</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#B8C7DC] border border-white/15 hover:text-white cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !hasChanges}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
