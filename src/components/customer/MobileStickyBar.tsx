import { Phone, MessageCircle, Calendar } from 'lucide-react';
import type { BusinessSettings } from '../../types';

interface MobileStickyBarProps {
  settings: BusinessSettings;
  onBookClick: () => void;
}

export function MobileStickyBar({ settings, onBookClick }: MobileStickyBarProps) {
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`;

  return (
    <div
      aria-label="Quick booking actions"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#111111]/95 backdrop-blur-md border-t border-white/15 grid grid-cols-3"
    >
      <a
        href={`tel:${settings.phoneHref}`}
        className="flex items-center justify-center gap-1.5 text-xs font-medium text-white border-r border-white/10 active:bg-[#1C1C1C]"
      >
        <Phone className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
        <span>Call</span>
      </a>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1.5 text-xs font-medium text-white border-r border-white/10 active:bg-[#1C1C1C]"
      >
        <MessageCircle className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>
      <button
        type="button"
        onClick={onBookClick}
        className="flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#FACC15] text-[#111111] active:bg-[#EAB308] cursor-pointer"
      >
        <Calendar className="h-4 w-4" aria-hidden="true" />
        <span>Book</span>
      </button>
    </div>
  );
}
