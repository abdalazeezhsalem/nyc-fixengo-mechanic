import { MessageSquareQuote } from 'lucide-react';
import type { TestimonialItem } from '../../types';

interface TestimonialsSectionProps {
  testimonials: TestimonialItem[];
  onBookClick: () => void;
}

const PLACEHOLDER_SLOTS = [
  { label: 'Review Slot 01', caption: 'Awaiting verified customer feedback via API' },
  { label: 'Review Slot 02', caption: 'Awaiting verified customer feedback via API' },
  { label: 'Review Slot 03', caption: 'Awaiting verified customer feedback via API' },
];

export function TestimonialsSection({ testimonials, onBookClick }: TestimonialsSectionProps) {
  return (
    <section id="testimonials" className="py-20 sm:py-24 bg-[#1C1C1C] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#FACC15] mb-3">Customer Testimonials</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06]">
              Verified Feedback Will Appear Here.
            </h2>
          </div>
          <p className="text-xs text-[#A3A3A3] max-w-xs leading-relaxed">
            This section is wired to <span className="font-mono text-white/80">GET /api/testimonials/</span>.
            No sample reviews or fabricated ratings are displayed.
          </p>
        </div>

        {testimonials.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((item) => (
              <figure
                key={item.id}
                className="bg-[#111111] border border-white/10 p-6 flex flex-col justify-between"
              >
                <blockquote className="text-sm text-[#D4D4D4] leading-relaxed mb-6">
                  “{item.comment}”
                </blockquote>
                <figcaption className="text-xs text-[#A3A3A3] border-t border-white/10 pt-4">
                  <span className="text-white font-semibold block">{item.authorName}</span>
                  <span>
                    {item.borough} · {item.vehicleLabel}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-px bg-white/10 border border-white/10">
            {PLACEHOLDER_SLOTS.map((slot) => (
              <div
                key={slot.label}
                className="bg-[#111111] p-7 flex flex-col justify-between min-h-[200px]"
              >
                <div>
                  <MessageSquareQuote className="h-5 w-5 text-[#FACC15]/70 mb-4" aria-hidden="true" />
                  <p className="text-sm font-medium text-white mb-2">{slot.label}</p>
                  <p className="text-sm text-[#A3A3A3] leading-relaxed">{slot.caption}</p>
                </div>
                <p className="text-xs text-[#A3A3A3] border-t border-white/10 pt-4 mt-6">
                  Publish real reviews from completed jobs
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-start">
          <button
            type="button"
            onClick={onBookClick}
            className="text-sm font-semibold text-[#FACC15] hover:text-white transition-colors cursor-pointer"
          >
            Schedule your first service request →
          </button>
        </div>
      </div>
    </section>
  );
}
