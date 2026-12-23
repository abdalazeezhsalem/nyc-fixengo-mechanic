import { Phone, MessageCircle, ArrowRight } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { FIXNGO_BRAND } from '../../constants/brand';
import type { BusinessSettings } from '../../types';

interface HeroSectionProps {
  settings: BusinessSettings;
  onBookClick: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_nyc_mechanic_1797681308840.jpg';

export function HeroSection({ settings, onBookClick }: HeroSectionProps) {
  const hasCustomPhone =
    Boolean(settings.phoneHref) &&
    Boolean(settings.phoneDisplay) &&
    !settings.phoneDisplay.includes('[Placeholder]');
  const phoneHref = hasCustomPhone ? settings.phoneHref : FIXNGO_BRAND.phoneHref;

  return (
    <section
      id="top"
      className="relative bg-[#0A1628] border-b border-white/10 min-h-[calc(100svh-4rem)] flex items-center overflow-hidden"
    >
      {/* Background photography matching the iconic NYC dusk engine-bay composition */}
      <SafeImage
        src={HERO_IMAGE}
        alt="FixNGo mobile mechanic inspecting a vehicle engine bay on a New York City street at dusk"
        fallbackTitle={FIXNGO_BRAND.name}
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      {/* Deep navy-tinted cinematic gradient scrim for sharp white headline contrast */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#0A1628]/90 via-[#0A1628]/60 to-[#0A1628]/25"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#0A1628]/80 via-transparent to-[#0A1628]/40"
        aria-hidden="true"
      />

      {/* Left-aligned Hero Copy */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-xl">
          <p className="text-sm font-medium text-[#FACC15] tracking-wide mb-3.5">
            {FIXNGO_BRAND.name} · {FIXNGO_BRAND.category} · New York City
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.0] mb-5">
            {FIXNGO_BRAND.mainSlogan}
          </h1>
          <p className="text-base sm:text-lg text-[#DCE6F2] leading-relaxed max-w-lg mb-8">
            {FIXNGO_BRAND.additionalMessage} On-location repairs for diesel and gasoline vehicles
            across all five NYC boroughs—without towing your car to a shop.
          </p>

          {/* Clean 3-button action row matching the reference composition */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBookClick}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Book Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href={`tel:${phoneHref}`}
              aria-label={`Call FixNGo at ${FIXNGO_BRAND.phoneDisplay}`}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-white bg-[#0A1628]/65 border border-white/25 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Call Now</span>
            </a>
            <a
              href={`${FIXNGO_BRAND.whatsappUrl}?text=${encodeURIComponent(
                'Hello FixNGo, I would like to ask about mobile mechanic availability.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Chat with FixNGo on WhatsApp at ${FIXNGO_BRAND.whatsappDisplay}`}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-white bg-[#0A1628]/65 border border-white/25 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
