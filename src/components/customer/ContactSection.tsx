import { Phone, MessageCircle, Mail, Clock, MapPin } from 'lucide-react';
import type { BusinessSettings } from '../../types';

interface ContactSectionProps {
  settings: BusinessSettings;
  onBookClick: () => void;
}

export function ContactSection({ settings, onBookClick }: ContactSectionProps) {
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Hello, I need a mobile mechanic in NYC.'
  )}`;

  return (
    <section id="contact" className="py-20 sm:py-24 bg-[#1C1C1C] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <p className="text-sm font-medium text-[#FACC15] mb-3">Contact</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-4">
              Reach Out Directly Before Booking.
            </h2>
            <p className="text-base text-[#A3A3A3] leading-relaxed max-w-lg mb-8">
              All contact details below are editable placeholders managed from the Admin
              Settings screen and prepared for the Django backend.
            </p>

            <div className="flex flex-wrap gap-3">
              <a
                href={`tel:${settings.phoneHref}`}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] transition-colors whitespace-nowrap"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call Now</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#111111] border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={onBookClick}
                className="px-5 py-3 text-sm font-medium text-white border border-white/20 hover:border-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Book a Service
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#111111] border border-white/10 divide-y divide-white/10">
            <div className="p-5 sm:p-6 flex items-start gap-4">
              <Phone className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#A3A3A3] mb-1">Phone</p>
                <a
                  href={`tel:${settings.phoneHref}`}
                  className="text-sm sm:text-base font-mono tabular-nums text-white hover:text-[#FACC15] transition-colors"
                >
                  {settings.phoneDisplay}
                </a>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-start gap-4">
              <Mail className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#A3A3A3] mb-1">Email</p>
                <a
                  href={`mailto:${settings.email}`}
                  className="text-sm sm:text-base text-white hover:text-[#FACC15] transition-colors break-all"
                >
                  {settings.email}
                </a>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-start gap-4">
              <Clock className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#A3A3A3] mb-1">Operating Hours</p>
                <p className="text-sm sm:text-base text-white tabular-nums">{settings.hoursDisplay}</p>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-start gap-4">
              <MapPin className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#A3A3A3] mb-1">Service Base</p>
                <p className="text-sm sm:text-base text-white">{settings.baseLocation}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
