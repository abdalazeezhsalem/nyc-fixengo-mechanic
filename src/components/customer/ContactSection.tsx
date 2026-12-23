import { Phone, MessageCircle, Globe, Mail, Clock, MapPin } from 'lucide-react';
import { FIXNGO_BRAND } from '../../constants/brand';
import type { BusinessSettings } from '../../types';

interface ContactSectionProps {
  settings: BusinessSettings;
  onBookClick: () => void;
}

export function ContactSection({ settings, onBookClick }: ContactSectionProps) {
  const hasCustomPhone =
    Boolean(settings.phoneDisplay) && !settings.phoneDisplay.includes('[Placeholder]');
  const phoneDisplay = hasCustomPhone ? settings.phoneDisplay : FIXNGO_BRAND.phoneDisplay;
  const phoneHref = hasCustomPhone && settings.phoneHref ? settings.phoneHref : FIXNGO_BRAND.phoneHref;
  const hasCustomEmail =
    Boolean(settings.email) &&
    !settings.email.includes('.example') &&
    !settings.email.includes('[Placeholder]');
  const hasCustomHours =
    Boolean(settings.hoursDisplay) && !settings.hoursDisplay.includes('[Editable]');

  return (
    <section id="contact" className="py-20 sm:py-24 bg-[#10223D] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <p className="text-sm font-medium text-[#FACC15] mb-3">Contact {FIXNGO_BRAND.name}</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-4">
              {FIXNGO_BRAND.supportingSlogan}
            </h2>
            <p className="text-base text-[#B8C7DC] leading-relaxed max-w-lg mb-8">
              {FIXNGO_BRAND.additionalMessage} Call us directly, message us on WhatsApp, or book
              your service request online across all five New York City boroughs.
            </p>

            <div className="flex flex-wrap gap-3">
              <a
                href={`tel:${phoneHref}`}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors whitespace-nowrap"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call Now</span>
              </a>
              <button
                type="button"
                onClick={onBookClick}
                className="px-6 py-3 text-sm font-semibold text-white bg-[#0A1628] border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors cursor-pointer whitespace-nowrap"
              >
                Book Now
              </button>
              <a
                href={`${FIXNGO_BRAND.whatsappUrl}?text=${encodeURIComponent(
                  'Hello FixNGo, I need a mobile mechanic in NYC.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#0A1628] border border-white/10 divide-y divide-white/10">
            <div className="p-5 sm:p-6 flex items-start gap-4">
              <Phone className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC] mb-1">Phone</p>
                <a
                  href={`tel:${phoneHref}`}
                  className="text-sm sm:text-base font-mono tabular-nums text-white hover:text-[#FACC15] transition-colors"
                >
                  {phoneDisplay}
                </a>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-start gap-4">
              <MessageCircle className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC] mb-1">WhatsApp</p>
                <a
                  href={FIXNGO_BRAND.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm sm:text-base font-mono tabular-nums text-white hover:text-[#FACC15] transition-colors"
                >
                  {FIXNGO_BRAND.whatsappDisplay}
                </a>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-start gap-4">
              <Globe className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC] mb-1">Website</p>
                <a
                  href={FIXNGO_BRAND.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm sm:text-base text-white hover:text-[#FACC15] transition-colors"
                >
                  {FIXNGO_BRAND.websiteLabel}
                </a>
              </div>
            </div>

            {hasCustomEmail && (
              <div className="p-5 sm:p-6 flex items-start gap-4">
                <Mail className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#B8C7DC] mb-1">Email</p>
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-sm sm:text-base text-white hover:text-[#FACC15] transition-colors break-all"
                  >
                    {settings.email}
                  </a>
                </div>
              </div>
            )}

            <div className="p-5 sm:p-6 flex items-start gap-4">
              <Clock className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC] mb-1">Scheduling</p>
                <p className="text-sm sm:text-base text-white tabular-nums">
                  {hasCustomHours ? settings.hoursDisplay : 'Flexible Scheduling'}
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-start gap-4">
              <MapPin className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#B8C7DC] mb-1">Service Areas</p>
                <p className="text-sm sm:text-base text-white">
                  Manhattan, Brooklyn, Queens, Bronx &amp; Staten Island
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
