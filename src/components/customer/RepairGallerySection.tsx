import { useEffect, useState } from 'react';
import { Camera, MapPin, Wrench, X } from 'lucide-react';
import type { RepairPhotoItem } from '../../types';

interface RepairGallerySectionProps {
  photos: RepairPhotoItem[];
}

export function RepairGallerySection({ photos }: RepairGallerySectionProps) {
  const [selected, setSelected] = useState<RepairPhotoItem | null>(null);

  useEffect(() => {
    if (!selected) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selected]);

  if (photos.length === 0) {
    return null;
  }

  return (
    <section id="gallery" className="py-16 sm:py-20 bg-[#10223D] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FACC15] mb-2">
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Recent Repairs</span>
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Real Jobs Completed Across NYC
            </h2>
          </div>
          <p className="text-sm text-[#B8C7DC] max-w-sm">
            Actual vehicles serviced by our mobile technicians on location.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelected(photo)}
              className="group text-left bg-[#0A1628] border border-white/10 hover:border-[#FACC15] transition-colors overflow-hidden flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FACC15]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#07101E]">
                <img
                  src={photo.imageUrl}
                  alt={photo.vehicleLabel ? `${photo.title} — ${photo.vehicleLabel}` : photo.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white group-hover:text-[#FACC15] transition-colors">
                    {photo.title}
                  </h3>
                  {photo.vehicleLabel && (
                    <p className="text-xs text-[#DCE6F2] mt-1">{photo.vehicleLabel}</p>
                  )}
                  {photo.caption && (
                    <p className="text-xs text-[#B8C7DC] leading-relaxed mt-2 line-clamp-2">
                      {photo.caption}
                    </p>
                  )}
                </div>

                {(photo.serviceName || photo.borough) && (
                  <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/10 text-[11px] text-[#B8C7DC]">
                    {photo.serviceName && (
                      <span className="inline-flex items-center gap-1">
                        <Wrench className="h-3 w-3 text-[#FACC15]" aria-hidden="true" />
                        <span>{photo.serviceName}</span>
                      </span>
                    )}
                    {photo.borough && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#FACC15]" aria-hidden="true" />
                        <span>{photo.borough}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0A1628] border border-white/15 max-w-3xl w-full overflow-hidden"
          >
            <div className="relative bg-black flex items-center justify-center max-h-[70vh] overflow-hidden">
              <img
                src={selected.imageUrl}
                alt={selected.title}
                className="w-full h-full max-h-[70vh] object-contain"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close photo preview"
                className="absolute top-3 right-3 h-9 w-9 bg-[#0A1628]/90 border border-white/20 text-white hover:border-[#FACC15] hover:text-[#FACC15] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-2">
              <h3 className="text-lg font-semibold text-white">{selected.title}</h3>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#FACC15]">
                {selected.vehicleLabel && <span>{selected.vehicleLabel}</span>}
                {selected.serviceName && <span>{selected.serviceName}</span>}
                {selected.borough && <span>{selected.borough}</span>}
              </div>
              {selected.caption && (
                <p className="text-sm text-[#DCE6F2] leading-relaxed pt-1">{selected.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
