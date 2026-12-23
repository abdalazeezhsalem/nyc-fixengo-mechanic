import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { NYC_BOROUGH_AREAS } from '../../services/mockAdapter';
import { FIXNGO_BRAND } from '../../constants/brand';
import type { BusinessSettings } from '../../types';

interface ServiceAreasSectionProps {
  settings: BusinessSettings;
  onSelectBorough?: (boroughName: string) => void;
}

interface BoroughShape {
  id: string;
  label: string;
  points: string;
  labelX: number;
  labelY: number;
}

const BOROUGH_MAP_SHAPES: BoroughShape[] = [
  {
    id: 'bronx',
    label: 'Bronx',
    points: '148,18 228,12 246,64 198,84 152,70',
    labelX: 196,
    labelY: 50,
  },
  {
    id: 'manhattan',
    label: 'Manhattan',
    points: '118,52 146,48 138,162 110,168',
    labelX: 128,
    labelY: 112,
  },
  {
    id: 'queens',
    label: 'Queens',
    points: '154,92 268,78 292,158 214,186 158,154',
    labelX: 222,
    labelY: 132,
  },
  {
    id: 'brooklyn',
    label: 'Brooklyn',
    points: '124,174 176,162 212,196 196,246 130,248 106,214',
    labelX: 158,
    labelY: 208,
  },
  {
    id: 'staten-island',
    label: 'Staten Island',
    points: '22,194 74,180 94,234 52,272 16,250',
    labelX: 54,
    labelY: 228,
  },
];

export function ServiceAreasSection({ settings, onSelectBorough }: ServiceAreasSectionProps) {
  const [selectedId, setSelectedId] = useState(NYC_BOROUGH_AREAS[0].id);
  const active = NYC_BOROUGH_AREAS.find((b) => b.id === selectedId) ?? NYC_BOROUGH_AREAS[0];

  return (
    <section id="areas" className="py-20 sm:py-24 bg-[#0A1628] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#FACC15] mb-3">Service Areas</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-4">
              Serving All Five NYC Boroughs.
            </h2>
            <p className="text-base text-[#B8C7DC] leading-relaxed mb-6">
              {settings.dispatchNote ||
                `${FIXNGO_BRAND.name} provides mobile auto repair across Manhattan, Brooklyn, Queens, the Bronx, and Staten Island.`}
            </p>

            {/* Interactive stylized 5-borough map */}
            <div className="bg-[#10223D] border border-white/10 p-4">
              <div className="flex items-center justify-between text-xs text-[#B8C7DC] mb-2">
                <span>Interactive Borough Overview</span>
                <span className="text-[#FACC15] font-medium">{active.name}</span>
              </div>
              <svg
                viewBox="0 0 310 288"
                role="img"
                aria-label="Stylized map of the five New York City boroughs served by FixNGo"
                className="w-full h-auto max-h-[260px]"
              >
                {BOROUGH_MAP_SHAPES.map((shape) => {
                  const isActive = shape.id === selectedId;
                  return (
                    <g
                      key={shape.id}
                      onClick={() => setSelectedId(shape.id)}
                      className="cursor-pointer"
                    >
                      <polygon
                        points={shape.points}
                        fill={isActive ? '#FACC15' : '#162E52'}
                        stroke={isActive ? '#FFFFFF' : 'rgba(255,255,255,0.22)'}
                        strokeWidth={isActive ? 2 : 1}
                        className="transition-colors hover:opacity-90"
                      />
                      <text
                        x={shape.labelX}
                        y={shape.labelY}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill={isActive ? '#0A1628' : '#DCE6F2'}
                        fontSize={shape.id === 'manhattan' ? 9 : 11}
                        fontWeight={isActive ? 700 : 500}
                        className="pointer-events-none select-none"
                        transform={
                          shape.id === 'manhattan'
                            ? `rotate(-82 ${shape.labelX} ${shape.labelY})`
                            : undefined
                        }
                      >
                        {shape.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <p className="text-[11px] text-[#B8C7DC] mt-2">
                Select any borough on the map or tabs to inspect neighborhoods and ZIP prefixes.
              </p>
            </div>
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
                        : 'text-[#B8C7DC] border-transparent hover:text-white'
                    }`}
                  >
                    {area.name}
                  </button>
                );
              })}
            </div>

            {/* Active borough detail */}
            <div className="bg-[#10223D] border border-white/10 p-6 sm:p-8 mb-6">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-5 w-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                  <h3 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
                    {active.name}
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#B8C7DC]">
                  ZIP prefixes: {active.zipPrefixes.join(', ')}xx
                </span>
              </div>

              <p className="text-sm text-[#DCE6F2] leading-relaxed mb-6">{active.summary}</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 py-5 border-t border-b border-white/10 mb-6">
                {active.neighborhoods.map((hood) => (
                  <span key={hood} className="text-sm text-[#B8C7DC]">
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

            {/* All 5 boroughs quick list */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {NYC_BOROUGH_AREAS.map((area) => {
                const isSelected = area.id === selectedId;
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => setSelectedId(area.id)}
                    className={`py-2.5 px-3 text-xs font-medium border transition-colors cursor-pointer text-center ${
                      isSelected
                        ? 'border-[#FACC15] bg-[#FACC15]/10 text-[#FACC15]'
                        : 'border-white/10 bg-[#10223D] text-[#B8C7DC] hover:text-white hover:border-white/25'
                    }`}
                  >
                    {area.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
