import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Can you repair my car while it is parked on an NYC street?',
    a: 'Yes, for most services—including brakes & rotors, oil changes, diagnostics, batteries, and suspension work—we can service your vehicle safely curbside, in a driveway, or in an accessible parking lot.',
  },
  {
    q: 'Do you work on both diesel and gasoline vehicles?',
    a: 'Yes. Our mobile technicians service both diesel and gasoline engines across all makes and models, from daily sedans and SUVs to light commercial vans.',
  },
  {
    q: 'How do pricing and quotes work?',
    a: 'There is no online payment required to book. After you submit your vehicle details and issue, we confirm availability and give you a clear quote by phone or WhatsApp before any repair begins.',
  },
  {
    q: 'What areas of New York City do you cover?',
    a: 'FixNGo serves all five NYC boroughs: Manhattan, Brooklyn, Queens, the Bronx, and Staten Island.',
  },
  {
    q: 'How do I confirm my appointment after submitting the booking form?',
    a: 'Right after submitting your request, tap the "Confirm on WhatsApp" button to lock in your details directly with our dispatch team, and we will follow up to confirm arrival.',
  },
  {
    q: 'What if my vehicle needs a full shop lift or major teardown?',
    a: 'If an inspection reveals a repair that cannot be completed safely on site, we let you know honestly before doing unnecessary work and explain the next best step.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-16 sm:py-20 bg-[#0A1628] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4">
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FACC15] mb-2">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>Common Questions</span>
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-[#B8C7DC] mt-3 leading-relaxed">
              Quick answers about mobile repairs, curbside parking, pricing, and NYC coverage.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-white/10 border-t border-b border-white/10">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openIndex === index;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <span className="text-base font-medium text-white group-hover:text-[#FACC15] transition-colors">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#FACC15] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-[#B8C7DC] leading-relaxed pr-8">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
