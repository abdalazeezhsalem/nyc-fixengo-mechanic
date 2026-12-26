import { Link } from 'react-router-dom';
import { FIXNGO_BRAND } from '../../constants/brand';
import type { BusinessSettings } from '../../types';

interface FooterProps {
  settings: BusinessSettings;
}

export function Footer({ settings }: FooterProps) {
  const hasCustomPhone =
    Boolean(settings.phoneDisplay) && !settings.phoneDisplay.includes('[Placeholder]');
  const phoneDisplay = hasCustomPhone ? settings.phoneDisplay : FIXNGO_BRAND.phoneDisplay;
  const phoneHref = hasCustomPhone && settings.phoneHref ? settings.phoneHref : FIXNGO_BRAND.phoneHref;
  const hasCustomName =
    Boolean(settings.businessName) &&
    !settings.businessName.toLowerCase().includes('nyc mobile mechanic');
  const businessName = hasCustomName ? settings.businessName : FIXNGO_BRAND.name;

  return (
    <footer className="bg-[#0A1628] border-t border-white/10 pt-14 pb-24 md:pb-14">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          <div className="lg:col-span-2">
            <Link
              to="/"
              className="font-[family-name:var(--font-display)] text-2xl font-bold text-white tracking-tight inline-block mb-2 hover:text-[#FACC15] transition-colors"
            >
              {businessName}
            </Link>
            <p className="text-xs text-[#FACC15] font-semibold tracking-wide mb-4">
              {FIXNGO_BRAND.mainSlogan}
            </p>
            <p className="text-sm text-[#B8C7DC] max-w-sm leading-relaxed">
              {FIXNGO_BRAND.additionalMessage} Serving Diesel &amp; Gasoline vehicles across all
              five New York City boroughs.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-white mb-4">Navigation</p>
            <ul className="space-y-2.5 text-sm text-[#B8C7DC]">
              <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/services" className="hover:text-white transition-colors">Services</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/service-areas" className="hover:text-white transition-colors">Service Areas</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              <li><Link to="/book-now" className="text-[#FACC15] hover:text-white transition-colors">Book Now</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-white mb-4">Connect</p>
            <ul className="space-y-2.5 text-sm text-[#B8C7DC]">
              <li>
                <a
                  href={`tel:${phoneHref}`}
                  className="font-mono tabular-nums text-white hover:text-[#FACC15] transition-colors"
                >
                  {phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={FIXNGO_BRAND.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#FACC15] transition-colors"
                >
                  WhatsApp ({FIXNGO_BRAND.whatsappDisplay})
                </a>
              </li>
              <li>
                <a
                  href={FIXNGO_BRAND.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#FACC15] transition-colors"
                >
                  {FIXNGO_BRAND.websiteLabel}
                </a>
              </li>
              <li className="pt-2">
                <Link to="/privacy" className="text-[#B8C7DC] hover:text-[#FACC15] transition-colors text-xs">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-[#B8C7DC] hover:text-[#FACC15] transition-colors text-xs">
                  Mechanic Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#B8C7DC]">
          <p>© {new Date().getFullYear()} {businessName}. All rights reserved.</p>
          <p>{FIXNGO_BRAND.supportingSlogan}</p>
        </div>
      </div>
    </footer>
  );
}
