import { useEffect, useState } from 'react';
import { RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';
import { settingsService } from '../../services/settingsService';
import { normalizeApiError } from '../../services/api';
import { API_BASE_URL, API_ENDPOINTS, USE_MOCK_API } from '../../services/config';
import { mockAdapter, DEFAULT_SETTINGS } from '../../services/mockAdapter';
import type { BusinessSettings } from '../../types';

export function AdminSettingsPage() {
  const [form, setForm] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    settingsService
      .get()
      .then((data) => {
        if (!cancelled) {
          setForm(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setNotice({ kind: 'error', text: normalizeApiError(err).message });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const updated = await settingsService.update(form);
      setForm(updated);
      setNotice({
        kind: 'success',
        text: 'Business settings saved and synced to the Customer Website.',
      });
    } catch (err) {
      setNotice({ kind: 'error', text: normalizeApiError(err).message });
    } finally {
      setSaving(false);
    }
  };

  const handleResetMock = () => {
    mockAdapter.resetSampleData();
    setForm(DEFAULT_SETTINGS);
    setNotice({ kind: 'success', text: 'Sample mock data reset to defaults.' });
  };

  const inputClass =
    'w-full bg-[#111111] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15]';

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Settings
        </h2>
        <p className="text-sm text-[#A3A3A3] mt-1">
          Edit business contact placeholders and review Django REST API integration settings.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Business Profile Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-[#1C1C1C] border border-white/10 p-6 sm:p-7 space-y-5"
        >
          <h3 className="text-sm font-semibold text-white border-b border-white/10 pb-3">
            Business Contact Placeholders
          </h3>

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-phone" className="block text-xs font-medium text-white mb-1.5">
                    Phone Display Text
                  </label>
                  <input
                    id="set-phone"
                    type="text"
                    value={form.phoneDisplay}
                    onChange={(e) => setForm((p) => ({ ...p, phoneDisplay: e.target.value }))}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="set-phone-href" className="block text-xs font-medium text-white mb-1.5">
                    Phone Dial Number (tel:)
                  </label>
                  <input
                    id="set-phone-href"
                    type="text"
                    value={form.phoneHref}
                    onChange={(e) => setForm((p) => ({ ...p, phoneHref: e.target.value }))}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-wa" className="block text-xs font-medium text-white mb-1.5">
                    WhatsApp Number (digits only)
                  </label>
                  <input
                    id="set-wa"
                    type="text"
                    value={form.whatsappNumber}
                    onChange={(e) => setForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="set-email" className="block text-xs font-medium text-white mb-1.5">
                    Contact Email
                  </label>
                  <input
                    id="set-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-hours" className="block text-xs font-medium text-white mb-1.5">
                    Operating Hours
                  </label>
                  <input
                    id="set-hours"
                    type="text"
                    value={form.hoursDisplay}
                    onChange={(e) => setForm((p) => ({ ...p, hoursDisplay: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="set-base" className="block text-xs font-medium text-white mb-1.5">
                    Base Location
                  </label>
                  <input
                    id="set-base"
                    type="text"
                    value={form.baseLocation}
                    onChange={(e) => setForm((p) => ({ ...p, baseLocation: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="set-mech-name" className="block text-xs font-medium text-white mb-1.5">
                  Mechanic Name Placeholder
                </label>
                <input
                  id="set-mech-name"
                  type="text"
                  value={form.mechanicNamePlaceholder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, mechanicNamePlaceholder: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="set-mech-bio" className="block text-xs font-medium text-white mb-1.5">
                  Mechanic Bio Placeholder
                </label>
                <textarea
                  id="set-mech-bio"
                  rows={3}
                  value={form.mechanicBioPlaceholder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, mechanicBioPlaceholder: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              {notice && (
                <p
                  className={`flex items-center gap-2 text-xs ${
                    notice.kind === 'error' ? 'text-red-400' : 'text-[#FACC15]'
                  }`}
                  role={notice.kind === 'error' ? 'alert' : 'status'}
                >
                  {notice.kind === 'error' ? (
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{notice.text}</span>
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
                {USE_MOCK_API ? (
                  <button
                    type="button"
                    onClick={handleResetMock}
                    className="inline-flex items-center gap-1.5 text-xs text-[#A3A3A3] hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Sample Data</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-xs font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </>
          )}
        </form>

        {/* Django REST API Integration Reference */}
        <section className="lg:col-span-5 bg-[#1C1C1C] border border-white/10 p-6 sm:p-7 space-y-5">
          <h3 className="text-sm font-semibold text-white border-b border-white/10 pb-3">
            Django REST API Integration
          </h3>

          <dl className="space-y-3 text-xs">
            <div>
              <dt className="text-[#A3A3A3] mb-0.5">Configured Base URL (VITE_API_BASE_URL)</dt>
              <dd className="font-mono text-white break-all">{API_BASE_URL}</dd>
            </div>
            <div>
              <dt className="text-[#A3A3A3] mb-0.5">Adapter Mode (VITE_USE_MOCK_API)</dt>
              <dd className="font-mono text-[#FACC15]">
                {USE_MOCK_API ? 'true (client-side mock adapter)' : 'false (live Django API)'}
              </dd>
            </div>
            <div>
              <dt className="text-[#A3A3A3] mb-0.5">Authentication Status</dt>
              <dd className="text-[#D4D4D4] leading-relaxed">
                Simple JWT authentication is wired with refresh token rotation and blacklisting via{' '}
                <span className="font-mono">POST /api{API_ENDPOINTS.authToken}</span> and{' '}
                <span className="font-mono">POST /api{API_ENDPOINTS.authRefresh}</span>.
              </dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-white/10">
            <p className="text-xs font-medium text-white mb-2.5">Connected Django Endpoints</p>
            <ul className="space-y-1.5 font-mono text-[11px] text-[#A3A3A3]">
              <li>POST /api{API_ENDPOINTS.authToken}</li>
              <li>POST /api{API_ENDPOINTS.customerLogin}</li>
              <li>POST /api{API_ENDPOINTS.authRegister}</li>
              <li>GET /api{API_ENDPOINTS.authMe}</li>
              <li>POST /api{API_ENDPOINTS.authRefresh}</li>
              <li>GET / POST /api{API_ENDPOINTS.services}</li>
              <li>PATCH / DELETE /api/services/&lt;id&gt;/</li>
              <li>GET / POST /api{API_ENDPOINTS.bookings}</li>
              <li>GET / PATCH / DELETE /api/bookings/&lt;id&gt;/</li>
              <li>GET /api{API_ENDPOINTS.bookingStats}</li>
              <li>GET /api{API_ENDPOINTS.myBookings}</li>
              <li>GET /api{API_ENDPOINTS.customers}</li>
              <li>GET / PATCH /api{API_ENDPOINTS.settings}</li>
              <li>GET /api{API_ENDPOINTS.testimonials}</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
