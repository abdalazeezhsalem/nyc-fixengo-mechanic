import { Link } from 'react-router-dom';
import { Phone, MessageCircle, Calendar } from 'lucide-react';
import { FIXNGO_BRAND } from '../../constants/brand';
import type { BusinessSettings } from '../../types';

interface MobileStickyBarProps {
  settings: BusinessSettings;
}

export function MobileStickyBar({ settings }: MobileStickyBarProps) {
  const hasCustomPhone =
    Boolean(settings.phoneDisplay) && !settings.phoneDisplay.includes('[Placeholder]');
  const phoneHref = hasCustomPhone && settings.phoneHref ? settings.phoneHref : FIXNGO_BRAND.phoneHref;

  return (
    <div
      aria-label="Quick booking actions"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0A1628]/95 backdrop-blur-md border-t border-white/15 grid grid-cols-3"
    >
      <a
        href={`tel:${phoneHref}`}
        className="flex items-center justify-center gap-1.5 text-xs font-medium text-white border-r border-white/10 active:bg-[#10223D]"
      >
        <Phone className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
        <span>Call</span>
      </a>
      <a
        href={FIXNGO_BRAND.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat with FixNGo on WhatsApp at ${FIXNGO_BRAND.whatsappDisplay}`}
        className="flex items-center justify-center gap-1.5 text-xs font-medium text-white border-r border-white/10 active:bg-[#10223D]"
      >
        <MessageCircle className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>
      <Link
        to="/book-now"
        className="flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#FACC15] text-[#0A1628] active:bg-[#EAB308]"
      >
        <Calendar className="h-4 w-4" aria-hidden="true" />
        <span>Book Now</span>
      </Link>
    </div>
  );
}
