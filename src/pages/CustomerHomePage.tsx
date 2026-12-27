import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CarFront,
  Cog,
  Disc3,
  Droplets,
  Gauge,
  MapPin,
  Phone,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { HeroSection } from '../components/customer/HeroSection';
import { MobileVsShopSection } from '../components/customer/MobileVsShopSection';
import { HowItWorksSection } from '../components/customer/HowItWorksSection';
import { RepairGallerySection } from '../components/customer/RepairGallerySection';
import { TestimonialsSection } from '../components/customer/TestimonialsSection';
import { FaqSection } from '../components/customer/FaqSection';
import { useSiteData } from '../components/customer/SiteLayout';
import { FIXNGO_BRAND } from '../constants/brand';
import { NYC_BOROUGH_AREAS } from '../services/mockAdapter';

function getServiceIcon(serviceName: string): LucideIcon {
  const normalized = serviceName.toLowerCase();
  if (normalized.includes('brake') || normalized.includes('rotor')) return Disc3;
  if (normalized.includes('oil')) return Droplets;
  if (
    normalized.includes('check engine') ||
    normalized.includes('diagnostic') ||
    normalized.includes('obd')
  ) {
    return Gauge;
  }
  if (normalized.includes('timing')) return Cog;
  if (normalized.includes('suspension')) return CarFront;
  return Wrench;
}

const PREVIEW_SERVICE_LABELS = [
  'Brakes & Rotors',
  'Oil Change',
  'Check Engine Light Repair',
  'Timing Chain',
  'Suspension Repairs',
  'Other Auto Repairs',
];

export function CustomerHomePage() {
  const { services, settings, testimonials, gallery, reload } = useSiteData();
  const navigate = useNavigate();

  const hasCustomPhone =
    Boolean(settings.phoneDisplay) && !settings.phoneDisplay.includes('[Placeholder]');
  const phoneDisplay = hasCustomPhone ? settings.phoneDisplay : FIXNGO_BRAND.phoneDisplay;
  const phoneHref =
    hasCustomPhone && settings.phoneHref ? settings.phoneHref : FIXNGO_BRAND.phoneHref;

  const previewItems =
    services.length > 0
      ? services.slice(0, 6).map((s) => ({ id: s.id, name: s.name }))
      : PREVIEW_SERVICE_LABELS.map((label) => ({ id: label, name: label }));

  return (
    <>
      <HeroSection settings={settings} onBookClick={() => navigate('/book-now')} />

      {/* Focused Services Preview */}
      <section className="py-16 sm:py-20 bg-[#10223D] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-medium text-[#FACC15] mb-2">Main Services</p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Mobile Auto Repair Across NYC
              </h2>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FACC15] hover:text-white transition-colors whitespace-nowrap"
            >
              <span>View All Services</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-white/10 border border-white/10">
            {previewItems.map((item) => {
              const Icon = getServiceIcon(item.name);
              return (
                <Link
                  key={item.id}
                  to="/services"
                  className="group bg-[#0A1628] hover:bg-[#162E52] px-6 py-5 flex items-center justify-between gap-4 transition-colors"
                >
                  <span className="flex items-center gap-3.5 text-sm sm:text-base font-semibold text-white group-hover:text-[#FACC15] transition-colors">
                    <Icon className="h-5 w-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                    <span>{item.name}</span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-[#B8C7DC] group-hover:text-[#FACC15] transition-transform group-hover:translate-x-0.5 shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
          <p className="text-xs text-[#B8C7DC] mt-5">
            {FIXNGO_BRAND.vehicleCompatibility} · All Makes &amp; Models
          </p>
        </div>
      </section>

      {/* Mobile Repair vs Repair Shop */}
      <MobileVsShopSection />

      {/* 4-Step Process */}
      <HowItWorksSection />

      {/* Focused Service Areas Preview */}
      <section className="py-16 sm:py-20 bg-[#0A1628] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-medium text-[#FACC15] mb-2">Coverage</p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white">
                All Five New York City Boroughs
              </h2>
            </div>
            <Link
              to="/service-areas"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FACC15] hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Explore Service Areas</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {NYC_BOROUGH_AREAS.map((borough) => (
              <Link
                key={borough.id}
                to="/service-areas"
                className="group bg-[#10223D] border border-white/10 hover:border-[#FACC15] px-4 py-5 flex items-center gap-2.5 transition-colors"
              >
                <MapPin className="h-4 w-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-white group-hover:text-[#FACC15] transition-colors">
                  {borough.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Completed Repair Photos Gallery */}
      <RepairGallerySection photos={gallery} />

      {/* Customer Reviews */}
      <TestimonialsSection
        testimonials={testimonials}
        onBookClick={() => navigate('/book-now')}
        onReviewCreated={() => {
          void reload();
        }}
      />

      {/* Frequently Asked Questions */}
      <FaqSection />

      {/* Final Booking Call-to-Action */}
      <section className="py-16 sm:py-20 bg-[#10223D]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#FACC15] mb-2">
              {FIXNGO_BRAND.supportingSlogan}
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3">
              Ready to Get Your Vehicle Back on the Road?
            </h2>
            <p className="text-sm sm:text-base text-[#B8C7DC] leading-relaxed">
              {FIXNGO_BRAND.additionalMessage}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/book-now"
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors whitespace-nowrap"
            >
              <span>Book Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={`tel:${phoneHref}`}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#0A1628] border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
            >
              <Phone className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
              <span className="font-mono tabular-nums">{phoneDisplay}</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
