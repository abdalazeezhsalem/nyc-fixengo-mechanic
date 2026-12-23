import {
  ArrowUpRight,
  CarFront,
  Cog,
  Disc3,
  Droplets,
  Gauge,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { FIXNGO_BRAND } from '../../constants/brand';
import type { ServiceItem } from '../../types';

interface ServicesSectionProps {
  services: ServiceItem[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectService: (service: ServiceItem) => void;
}

const SERVICES_IMAGE = '/src/assets/images/fixngo_services_brakes_1798026654913.jpg';

function getServiceIcon(serviceName: string): LucideIcon {
  const normalized = serviceName.toLowerCase();
  if (normalized.includes('brake') || normalized.includes('rotor')) return Disc3;
  if (normalized.includes('oil')) return Droplets;
  if (normalized.includes('check engine') || normalized.includes('diagnostic') || normalized.includes('obd')) {
    return Gauge;
  }
  if (normalized.includes('timing')) return Cog;
  if (normalized.includes('suspension')) return CarFront;
  return Wrench;
}

export function ServicesSection({
  services,
  isLoading,
  error,
  onRetry,
  onSelectService,
}: ServicesSectionProps) {
  return (
    <section id="services" className="py-20 sm:py-24 bg-[#10223D] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Header + featured editorial image */}
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch mb-14">
          <div className="lg:col-span-7 flex flex-col justify-end">
            <p className="text-sm font-medium text-[#FACC15] mb-3">
              {FIXNGO_BRAND.name} Services
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-4">
              Mobile Auto Repair Built Around Your Schedule.
            </h2>
            <p className="text-base text-[#B8C7DC] leading-relaxed max-w-xl mb-5">
              Select any service below to pre-fill the booking form. Final quotes are confirmed by
              vehicle year, make, model, and required parts before any work begins—no surprise
              pricing.
            </p>
            <p className="text-sm font-medium text-white">
              {FIXNGO_BRAND.vehicleCompatibility} · All Makes &amp; Models · Quote Before Repair
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="relative h-64 lg:h-full min-h-[240px] border border-white/10 overflow-hidden bg-[#0A1628]">
              <SafeImage
                src={SERVICES_IMAGE}
                alt="FixNGo mechanic servicing disc brakes and slotted rotors with a torque wrench"
                fallbackTitle="Mobile Brake & Auto Repair"
                className="h-full w-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0A1628]/85 via-transparent to-transparent"
                aria-hidden="true"
              />
              <p className="absolute bottom-4 left-4 right-4 text-xs text-white/95">
                Brakes, diagnostics, maintenance &amp; repairs performed on location
              </p>
            </div>
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-48 bg-[#0A1628] border border-white/10 animate-pulse p-5"
              />
            ))}
          </div>
        )}

        {/* Error state */}
        {!isLoading && error && (
          <div className="border border-red-500/40 bg-[#0A1628] p-8 text-center">
            <p className="text-sm text-red-300 mb-4">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors cursor-pointer"
            >
              Retry Loading Services
            </button>
          </div>
        )}

        {/* Populated grid (API-driven) */}
        {!isLoading && !error && services.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px bg-white/10 border border-white/10">
            {services.map((service, index) => {
              const Icon = getServiceIcon(service.name);
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => onSelectService(service)}
                  className="group text-left bg-[#0A1628] hover:bg-[#162E52] p-6 sm:p-7 flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#FACC15]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <Icon className="h-5 w-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                      <span className="text-xs text-[#B8C7DC] font-mono tabular-nums">
                        {String(index + 1).padStart(2, '0')} · {service.category}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-white group-hover:text-[#FACC15] transition-colors mb-2.5 leading-snug">
                      {service.name}
                    </h3>
                    <p className="text-sm text-[#B8C7DC] leading-relaxed mb-6">
                      {service.shortDescription}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-4 border-t border-white/10 text-xs text-[#B8C7DC]">
                    <span className="tabular-nums">
                      {[service.estimatedDuration, service.priceNote].filter(Boolean).join(' · ') ||
                        'Quote on request'}
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-[#B8C7DC] group-hover:text-[#FACC15] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {!isLoading && !error && services.length === 0 && (
          <div className="border border-white/10 bg-[#0A1628] p-10 text-center text-sm text-[#B8C7DC]">
            No active services are currently listed.
          </div>
        )}
      </div>
    </section>
  );
}
