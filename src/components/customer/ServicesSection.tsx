import { ArrowUpRight } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import type { ServiceItem } from '../../types';

interface ServicesSectionProps {
  services: ServiceItem[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectService: (service: ServiceItem) => void;
}

const DIAGNOSTICS_IMAGE = '/src/assets/images/service_diagnostics_1797681307862.jpg';

export function ServicesSection({
  services,
  isLoading,
  error,
  onRetry,
  onSelectService,
}: ServicesSectionProps) {
  return (
    <section id="services" className="py-20 sm:py-24 bg-[#1C1C1C] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Header + featured editorial image */}
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch mb-14">
          <div className="lg:col-span-7 flex flex-col justify-end">
            <p className="text-sm font-medium text-[#FACC15] mb-3">Automotive Services</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-4">
              On-Location Diagnostics, Maintenance, and Repairs.
            </h2>
            <p className="text-base text-[#A3A3A3] leading-relaxed max-w-xl">
              Select any service below to pre-fill the booking form. Final pricing is confirmed
              by vehicle year, make, model, and parts selection prior to starting work.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="relative h-64 lg:h-full min-h-[240px] border border-white/10 overflow-hidden bg-[#111111]">
              <SafeImage
                src={DIAGNOSTICS_IMAGE}
                alt="Mechanic testing engine bay electrical sensor with automotive multimeter"
                fallbackTitle="On-Site Diagnostics"
                className="h-full w-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#111111]/85 via-transparent to-transparent"
                aria-hidden="true"
              />
              <p className="absolute bottom-4 left-4 right-4 text-xs text-white/90">
                Diagnostic scan &amp; electrical inspection performed on location
              </p>
            </div>
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-48 bg-[#111111] border border-white/10 animate-pulse p-5"
              />
            ))}
          </div>
        )}

        {/* Error state */}
        {!isLoading && error && (
          <div className="border border-red-500/40 bg-[#111111] p-8 text-center">
            <p className="text-sm text-red-300 mb-4">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 text-sm font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] transition-colors cursor-pointer"
            >
              Retry Loading Services
            </button>
          </div>
        )}

        {/* Populated grid */}
        {!isLoading && !error && services.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 border border-white/10">
            {services.map((service, index) => (
              <button
                key={service.id}
                type="button"
                onClick={() => onSelectService(service)}
                className="group text-left bg-[#111111] hover:bg-[#171717] p-6 flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#FACC15]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4 text-xs text-[#A3A3A3]">
                    <span className="font-mono tabular-nums text-[#FACC15]">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <span>{service.category}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white group-hover:text-[#FACC15] transition-colors mb-2 leading-snug">
                    {service.name}
                  </h3>
                  <p className="text-sm text-[#A3A3A3] leading-relaxed mb-6">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-4 border-t border-white/10 text-xs text-[#A3A3A3]">
                  <span className="tabular-nums">
                    {[service.estimatedDuration, service.priceNote].filter(Boolean).join(' · ') ||
                      'Quote on request'}
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-[#A3A3A3] group-hover:text-[#FACC15] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </button>
            ))}
          </div>
        )}

        {!isLoading && !error && services.length === 0 && (
          <div className="border border-white/10 bg-[#111111] p-10 text-center text-sm text-[#A3A3A3]">
            No active services are currently listed.
          </div>
        )}
      </div>
    </section>
  );
}
