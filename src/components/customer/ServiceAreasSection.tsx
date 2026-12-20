import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { NYC_BOROUGH_AREAS } from '../../services/mockAdapter';
import type { BusinessSettings } from '../../types';

interface ServiceAreasSectionProps {
  settings: BusinessSettings;
  onSelectBorough?: (boroughName: string) => void;
}

export function ServiceAreasSection({ settings, onSelectBorough }: ServiceAreasSectionProps) {
  const [selectedId, setSelectedId] = useState(NYC_BOROUGH_AREAS[0].id);
  const active = NYC_BOROUGH_AREAS.find((b) => b.id === selectedId) ?? NYC_BOROUGH_AREAS[0];

  return (
    <section id="areas" className="py-20 sm:py-24 bg-[#111111] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#FACC15] mb-3">Service Areas</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-4">
              Covering All Five Boroughs of New York City.
            </h2>
            <p className="text-base text-[#A3A3A3] leading-relaxed mb-6">
              {settings.dispatchNote}
            </p>
            <p className="text-xs text-[#A3A3A3]">
              Select a borough to view typical neighborhoods and ZIP prefixes served.
            </p>
          </div>

          <div className="lg:col-span-7">
            {/* Interactive borough segmented tabs */}
            <div
              role="tablist"
              aria-label="NYC Boroughs"
              className="flex flex-wrap gap-1 border-b border-white/10 mb-8"
            >
              {NYC_BOROUGH_AREAS.map((area) => {
                const isSelected = area.id === selectedId;
                return (
                  <button
                    key={area.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedId(area.id)}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'text-[#FACC15] border-[#FACC15]'
                        : 'text-[#A3A3A3] border-transparent hover:text-white'
                    }`}
                  >
                    {area.name}
                  </button>
                );
              })}
            </div>

            {/* Active borough detail */}
            <div className="bg-[#1C1C1C] border border-white/10 p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-5 w-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                  <h3 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
                    {active.name}
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#A3A3A3]">
                  ZIP prefixes: {active.zipPrefixes.join(', ')}xx
                </span>
              </div>

              <p className="text-sm text-[#D4D4D4] leading-relaxed mb-6">{active.summary}</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 py-5 border-t border-b border-white/10 mb-6">
                {active.neighborhoods.map((hood) => (
                  <span key={hood} className="text-sm text-[#A3A3A3]">
                    {hood}
                  </span>
                ))}
              </div>

              {onSelectBorough && (
                <button
                  type="button"
                  onClick={() => onSelectBorough(active.name)}
                  className="text-sm font-semibold text-[#FACC15] hover:text-white transition-colors cursor-pointer"
                >
                  Request service in {active.name} →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
