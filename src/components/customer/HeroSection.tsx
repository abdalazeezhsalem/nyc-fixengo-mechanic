import { Phone, MessageCircle, ArrowRight } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import type { BusinessSettings } from '../../types';

interface HeroSectionProps {
  settings: BusinessSettings;
  onBookClick: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_nyc_mechanic_1797681308840.jpg';

const KEY_PILLARS = [
  { label: 'Service Area', value: 'All 5 NYC Boroughs' },
  { label: 'Dispatch Model', value: 'Curbside, Driveway & Lot' },
  { label: 'Estimate Policy', value: 'Approved Before Repair' },
  { label: 'Scheduling', value: 'Direct Request Form' },
];

export function HeroSection({ settings, onBookClick }: HeroSectionProps) {
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Hello, I would like to ask about mobile mechanic availability in NYC.'
  )}`;

  return (
    <section id="top" className="relative bg-[#111111] border-b border-white/10">
      <div className="relative min-h-[600px] lg:min-h-[660px] flex items-end lg:items-center overflow-hidden">
        {/* Background photography with measured scrim for WCAG AA contrast */}
        <SafeImage
          src={HERO_IMAGE}
          alt="Mobile automotive mechanic inspecting an engine bay on a Brooklyn street at dusk"
          fallbackTitle="NYC Mobile Mechanic"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#111111]/95 via-[#111111]/80 to-[#111111]/35"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-[#111111]/30"
          aria-hidden="true"
        />

        {/* Hero Copy */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 py-16 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#FACC15] tracking-wide mb-4">
              Independent Mobile Auto Service · New York City
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.02] mb-5">
              We Come To You.
            </h1>
            <p className="text-base sm:text-lg text-[#D4D4D4] leading-relaxed max-w-xl mb-8">
              On-location diagnostics, brake work, battery replacement, and routine vehicle
              maintenance at your home, office, or curbside parking spot across NYC—without
              towing your car to a shop.
            </p>

            {/* Primary CTA + Secondary direct contact actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Book a Service</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href={`tel:${settings.phoneHref}`}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-white bg-[#1C1C1C]/90 border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call Now</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-white bg-[#1C1C1C]/90 border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width 4-column summary strip below hero */}
      <div className="bg-[#1C1C1C] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          {KEY_PILLARS.map((item) => (
            <div key={item.label} className="py-5 px-2 lg:px-6 first:lg:pl-0 last:lg:pr-0">
              <p className="text-xs text-[#A3A3A3] mb-1">{item.label}</p>
              <p className="text-sm font-semibold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
