import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2, ArrowRight, MessageCircle } from 'lucide-react';
import { bookingsService, generateIdempotencyKey } from '../../services/bookingsService';
import { normalizeApiError } from '../../services/api';
import { USE_MOCK_API } from '../../services/config';
import { FIXNGO_BRAND } from '../../constants/brand';
import {
  getLocalTodayIso,
  hasValidationErrors,
  isValidNycZip,
  validateBookingPayload,
} from '../../utils/bookingValidation';
import {
  createBookingSubmissionController,
  createEmptyBookingForm,
  formatBookingSubmitError,
} from '../../utils/bookingSubmission';
import { useAuth } from '../../context/AuthContext';
import { BOOKING_STATUS_LABELS } from '../../types';
import type { BookingFieldErrors } from '../../utils/bookingValidation';
import type { BookingPayload, BookingRecord, BusinessSettings, ServiceItem } from '../../types';

interface BookingFormSectionProps {
  services: ServiceItem[];
  settings?: BusinessSettings;
  preselectedServiceId: string;
  preselectedBoroughHint?: string;
}

const TIME_WINDOWS = [
  '08:00 AM',
  '09:00 AM',
  '10:00 AM',
  '11:30 AM',
  '01:00 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
];

export function BookingFormSection({
  services,
  settings,
  preselectedServiceId,
  preselectedBoroughHint,
}: BookingFormSectionProps) {
  const { user, isAuthenticated, role } = useAuth();
  const submissionControllerRef = useRef(
    createBookingSubmissionController(generateIdempotencyKey)
  );
  const [form, setForm] = useState<BookingPayload>(() =>
    createEmptyBookingForm({ todayIso: getLocalTodayIso() })
  );
  const [errors, setErrors] = useState<BookingFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (isAuthenticated && role === 'CUSTOMER' && user) {
      const fullName = `${user.firstName} ${user.lastName}`.trim();
      if (fullName) {
        setForm((prev) => ({
          ...prev,
          fullName: prev.fullName || fullName,
        }));
      }
    }
  }, [isAuthenticated, role, user]);

  useEffect(() => {
    if (preselectedServiceId) {
      const matched = services.find((s) => s.id === preselectedServiceId);
      if (matched) {
        setForm((prev) => ({
          ...prev,
          requestedServiceId: matched.id,
          requestedServiceName: matched.name,
        }));
        setErrors((prev) => ({ ...prev, requestedServiceId: undefined }));
      }
    }
  }, [preselectedServiceId, services]);

  useEffect(() => {
    if (preselectedBoroughHint) {
      setForm((prev) =>
        prev.serviceAddress.trim()
          ? prev
          : { ...prev, serviceAddress: `${preselectedBoroughHint}, NY` }
      );
    }
  }, [preselectedBoroughHint]);

  const updateField = <K extends keyof BookingPayload>(field: K, value: BookingPayload[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const handleServiceChange = (serviceId: string) => {
    const matched = services.find((s) => s.id === serviceId);
    setForm((prev) => ({
      ...prev,
      requestedServiceId: serviceId,
      requestedServiceName: matched?.name ?? '',
    }));
    if (errors.requestedServiceId) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.requestedServiceId;
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submissionControllerRef.current.isLocked()) {
      return;
    }

    setSubmitError(null);

    const validationErrors = validateBookingPayload(form);
    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const outcome = await submissionControllerRef.current.run((idempotencyKey) =>
        bookingsService.create(form, { idempotencyKey })
      );
      if (!outcome.skipped) {
        setConfirmation(outcome.result);
        setErrors({});
      }
    } catch (err) {
      const normalized = normalizeApiError(err);
      setSubmitError(formatBookingSubmitError(normalized));
      if (normalized.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...normalized.fieldErrors }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    submissionControllerRef.current.resetKey();
    const customerFullName =
      isAuthenticated && role === 'CUSTOMER' && user
        ? `${user.firstName} ${user.lastName}`.trim()
        : '';
    const matchedService = preselectedServiceId
      ? services.find((s) => s.id === preselectedServiceId)
      : undefined;

    setConfirmation(null);
    setForm(
      createEmptyBookingForm({
        todayIso: getLocalTodayIso(),
        fullName: customerFullName,
        serviceId: matchedService?.id ?? '',
        serviceName: matchedService?.name ?? '',
        boroughHint: preselectedBoroughHint ?? '',
      })
    );
    setErrors({});
    setSubmitError(null);
  };

  const showZipWarning =
    form.zipCode.trim().length === 5 && !isValidNycZip(form.zipCode) && !errors.zipCode;

  const inputBaseClass =
    'w-full bg-[#0A1628] border border-white/15 px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15] transition-colors';

  return (
    <section id="booking" className="py-20 sm:py-24 bg-[#0A1628] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left column context */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <p className="text-sm font-medium text-[#FACC15] mb-3">Book with FixNGo</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-4">
              Request On-Site Service.
            </h2>
            <p className="text-sm sm:text-base text-[#B8C7DC] leading-relaxed mb-8">
              CALL US, WE COME TO YOU. Share your diesel or gasoline vehicle details, location,
              and preferred appointment window across all 5 NYC boroughs.
              {USE_MOCK_API ? ' Currently running in local preview mode.' : ''}
            </p>

            <div className="border-t border-white/10 pt-6 space-y-4 text-xs text-[#B8C7DC]">
              <div>
                <p className="text-white font-medium mb-1">Before the technician arrives</p>
                <p className="leading-relaxed">
                  Ensure the vehicle is in a legal, accessible parking spot or private driveway
                  with space to safely inspect under the hood or wheels.
                </p>
              </div>
              <div>
                <p className="text-white font-medium mb-1">Booking status workflow</p>
                <p className="leading-relaxed">
                  Pending → Confirmed → On The Way → In Progress → Completed (or Cancelled)
                </p>
              </div>
            </div>
          </div>

          {/* Right column form / confirmation */}
          <div className="lg:col-span-8">
            {confirmation ? (() => {
              const rawWa = settings?.whatsappNumber?.replace(/\D/g, '') ?? '';
              const waDigits =
                rawWa && rawWa !== '12125550199' ? rawWa : FIXNGO_BRAND.whatsappNumber;
              const waMessage = [
                `Hello FixNGo, please confirm my booking:`,
                `• Name: ${confirmation.fullName}`,
                `• Vehicle: ${confirmation.vehicleYear} ${confirmation.vehicleMake} ${confirmation.vehicleModel}`,
                `• Service: ${confirmation.requestedServiceName}`,
                `• Schedule: ${confirmation.preferredDate} at ${confirmation.preferredTime}`,
                `• Location: ${confirmation.serviceAddress} (${confirmation.zipCode})`,
              ].join('\n');
              const confirmWhatsappHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
                waMessage
              )}`;

              return (
                <div
                  data-testid="booking-confirmation"
                  className="bg-[#10223D] border border-[#FACC15]/40 p-7 sm:p-10"
                >
                  <div className="flex items-start gap-3 mb-5">
                    <CheckCircle2 className="h-6 w-6 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-[#FACC15] mb-1">Request Received</p>
                      <h3 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
                        Confirm Your Booking on WhatsApp
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm text-[#DCE6F2] leading-relaxed mb-6">
                    Your service request has been saved with status{' '}
                    <strong className="text-[#FACC15] font-semibold">
                      {BOOKING_STATUS_LABELS[confirmation.status]}
                    </strong>.
                    Tap below to send your appointment summary to FixNGo on WhatsApp and receive
                    your confirmation directly on your phone.
                    {USE_MOCK_API &&
                      ' In preview mode, this record is stored in the frontend mock adapter so you can review and manage it directly inside the Admin Dashboard.'}
                  </p>

                  <div className="mb-6">
                    <a
                      href={confirmWhatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Send &amp; Confirm via WhatsApp</span>
                    </a>
                  </div>

                  <dl className="grid sm:grid-cols-2 gap-4 py-6 border-t border-b border-white/10 text-sm mb-8">
                    <div>
                      <dt className="text-xs text-[#B8C7DC] mb-0.5">Customer</dt>
                      <dd className="text-white font-medium">{confirmation.fullName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#B8C7DC] mb-0.5">Phone</dt>
                      <dd className="text-white font-mono tabular-nums">{confirmation.phoneNumber}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#B8C7DC] mb-0.5">Vehicle</dt>
                      <dd className="text-white font-medium">
                        {confirmation.vehicleYear} {confirmation.vehicleMake} {confirmation.vehicleModel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#B8C7DC] mb-0.5">Requested Service</dt>
                      <dd className="text-white font-medium">{confirmation.requestedServiceName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#B8C7DC] mb-0.5">Location</dt>
                      <dd className="text-white">
                        {confirmation.serviceAddress} ({confirmation.zipCode})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#B8C7DC] mb-0.5">Preferred Schedule</dt>
                      <dd className="text-white font-mono tabular-nums">
                        {confirmation.preferredDate} · {confirmation.preferredTime}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleBookAnother}
                      className="px-5 py-3 text-sm font-semibold text-white bg-[#0A1628] border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors cursor-pointer"
                    >
                      Submit Another Request
                    </button>
                    {role === 'CUSTOMER' && (
                      <Link
                        to="/my-bookings"
                        className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors"
                      >
                        <span>View My Bookings</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                    {(role === 'MECHANIC' || USE_MOCK_API) && (
                      <Link
                        to="/admin/bookings"
                        className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors"
                      >
                        <span>View in Admin Dashboard</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })() : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-[#10223D] border border-white/10 p-6 sm:p-8 space-y-6"
              >
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-4 bg-red-950/50 border border-red-500/40 text-sm text-red-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Contact Details */}
                <fieldset className="space-y-4">
                  <legend className="text-xs font-semibold text-[#FACC15] mb-3">
                    01. Contact Details
                  </legend>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="fullName" className="block text-xs font-medium text-white mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="fullName"
                        type="text"
                        value={form.fullName}
                        onChange={(e) => updateField('fullName', e.target.value)}
                        placeholder="e.g., Alex Morgan"
                        className={inputBaseClass}
                        aria-invalid={Boolean(errors.fullName)}
                      />
                      {errors.fullName && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="phoneNumber" className="block text-xs font-medium text-white mb-1.5">
                        Phone Number *
                      </label>
                      <input
                        id="phoneNumber"
                        type="tel"
                        value={form.phoneNumber}
                        onChange={(e) => updateField('phoneNumber', e.target.value)}
                        placeholder="646-823-0870"
                        className={`${inputBaseClass} font-mono tabular-nums`}
                        aria-invalid={Boolean(errors.phoneNumber)}
                      />
                      {errors.phoneNumber && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.phoneNumber}</p>
                      )}
                    </div>
                  </div>
                </fieldset>

                {/* Vehicle Details */}
                <fieldset className="pt-6 border-t border-white/10 space-y-4">
                  <legend className="text-xs font-semibold text-[#FACC15] mb-3">
                    02. Vehicle Information
                  </legend>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="vehicleMake" className="block text-xs font-medium text-white mb-1.5">
                        Vehicle Make *
                      </label>
                      <input
                        id="vehicleMake"
                        type="text"
                        value={form.vehicleMake}
                        onChange={(e) => updateField('vehicleMake', e.target.value)}
                        placeholder="Toyota"
                        className={inputBaseClass}
                        aria-invalid={Boolean(errors.vehicleMake)}
                      />
                      {errors.vehicleMake && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.vehicleMake}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="vehicleModel" className="block text-xs font-medium text-white mb-1.5">
                        Vehicle Model *
                      </label>
                      <input
                        id="vehicleModel"
                        type="text"
                        value={form.vehicleModel}
                        onChange={(e) => updateField('vehicleModel', e.target.value)}
                        placeholder="Camry"
                        className={inputBaseClass}
                        aria-invalid={Boolean(errors.vehicleModel)}
                      />
                      {errors.vehicleModel && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.vehicleModel}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="vehicleYear" className="block text-xs font-medium text-white mb-1.5">
                        Vehicle Year *
                      </label>
                      <input
                        id="vehicleYear"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={form.vehicleYear}
                        onChange={(e) => updateField('vehicleYear', e.target.value.replace(/\D/g, ''))}
                        placeholder="2020"
                        className={`${inputBaseClass} font-mono tabular-nums`}
                        aria-invalid={Boolean(errors.vehicleYear)}
                      />
                      {errors.vehicleYear && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.vehicleYear}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="requestedServiceId" className="block text-xs font-medium text-white mb-1.5">
                      Requested Service *
                    </label>
                    <select
                      id="requestedServiceId"
                      value={form.requestedServiceId}
                      onChange={(e) => handleServiceChange(e.target.value)}
                      className={inputBaseClass}
                      aria-invalid={Boolean(errors.requestedServiceId)}
                    >
                      <option value="">Select a service...</option>
                      {services.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {srv.estimatedDuration ? `${srv.name} (${srv.estimatedDuration})` : srv.name}
                        </option>
                      ))}
                    </select>
                    {services.length === 0 && (
                      <p className="mt-1.5 text-xs text-amber-300">
                        No services are currently available. Please try refreshing once the backend is running.
                      </p>
                    )}
                    {errors.requestedServiceId && (
                      <p className="mt-1.5 text-xs text-red-400">{errors.requestedServiceId}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="problemDescription" className="block text-xs font-medium text-white mb-1.5">
                      Problem Description *
                    </label>
                    <textarea
                      id="problemDescription"
                      rows={4}
                      value={form.problemDescription}
                      onChange={(e) => updateField('problemDescription', e.target.value)}
                      placeholder="Describe symptoms, dashboard warning lights, noises, or specific work requested..."
                      className={inputBaseClass}
                      aria-invalid={Boolean(errors.problemDescription)}
                    />
                    {errors.problemDescription && (
                      <p className="mt-1.5 text-xs text-red-400">{errors.problemDescription}</p>
                    )}
                  </div>
                </fieldset>

                {/* Location & Schedule */}
                <fieldset className="pt-6 border-t border-white/10 space-y-4">
                  <legend className="text-xs font-semibold text-[#FACC15] mb-3">
                    03. Location &amp; Preferred Time
                  </legend>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="serviceAddress" className="block text-xs font-medium text-white mb-1.5">
                        Service Address *
                      </label>
                      <input
                        id="serviceAddress"
                        type="text"
                        value={form.serviceAddress}
                        onChange={(e) => updateField('serviceAddress', e.target.value)}
                        placeholder="Street address, cross street, or parking lot"
                        className={inputBaseClass}
                        aria-invalid={Boolean(errors.serviceAddress)}
                      />
                      {errors.serviceAddress && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.serviceAddress}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="zipCode" className="block text-xs font-medium text-white mb-1.5">
                        ZIP Code *
                      </label>
                      <input
                        id="zipCode"
                        type="text"
                        inputMode="numeric"
                        maxLength={5}
                        value={form.zipCode}
                        onChange={(e) => updateField('zipCode', e.target.value.replace(/\D/g, ''))}
                        placeholder="11217"
                        className={`${inputBaseClass} font-mono tabular-nums`}
                        aria-invalid={Boolean(errors.zipCode)}
                      />
                      {errors.zipCode && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.zipCode}</p>
                      )}
                      {showZipWarning && (
                        <p className="mt-1.5 text-xs text-amber-300">
                          ZIP looks outside standard NYC boroughs—please double-check.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="preferredDate" className="block text-xs font-medium text-white mb-1.5">
                        Preferred Date *
                      </label>
                      <input
                        id="preferredDate"
                        type="date"
                        min={getLocalTodayIso()}
                        value={form.preferredDate}
                        onChange={(e) => updateField('preferredDate', e.target.value)}
                        className={`${inputBaseClass} font-mono tabular-nums`}
                        aria-invalid={Boolean(errors.preferredDate)}
                      />
                      {errors.preferredDate && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.preferredDate}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="preferredTime" className="block text-xs font-medium text-white mb-1.5">
                        Preferred Time *
                      </label>
                      <select
                        id="preferredTime"
                        value={form.preferredTime}
                        onChange={(e) => updateField('preferredTime', e.target.value)}
                        className={`${inputBaseClass} font-mono tabular-nums`}
                        aria-invalid={Boolean(errors.preferredTime)}
                      >
                        {TIME_WINDOWS.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                      {errors.preferredTime && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.preferredTime}</p>
                      )}
                    </div>
                  </div>
                </fieldset>

                <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10">
                  <p className="text-xs text-[#B8C7DC]">
                    No payment is charged when submitting a request.
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{isSubmitting ? 'Submitting Request...' : 'Submit Booking Request'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
