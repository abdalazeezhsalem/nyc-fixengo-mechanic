import { FIXNGO_BENEFITS, FIXNGO_BRAND, FIXNGO_HIGHLIGHTS } from '../../constants/brand';

export function WhyChooseUsSection() {
  return (
    <section id="why-us" className="py-20 sm:py-24 bg-[#0A1628] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#FACC15] mb-3">
              Why Choose {FIXNGO_BRAND.name}?
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-5">
              {FIXNGO_BRAND.supportingSlogan}
            </h2>
            <p className="text-base text-[#B8C7DC] leading-relaxed max-w-md mb-8">
              {FIXNGO_BRAND.additionalMessage} Reliable mobile maintenance and diagnostics built
              around your day.
            </p>

            <ul className="border-t border-white/10 divide-y divide-white/10">
              {FIXNGO_HIGHLIGHTS.map((highlight) => (
                <li
                  key={highlight}
                  className="py-3 text-sm font-medium text-white flex items-center gap-3"
                >
                  <span className="h-1.5 w-1.5 bg-[#FACC15] shrink-0" aria-hidden="true" />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 divide-y divide-white/10 border-t border-b border-white/10">
            {FIXNGO_BENEFITS.map((reason) => (
              <div
                key={reason.number}
                className="py-6 sm:py-7 grid sm:grid-cols-[56px_1fr] gap-2 sm:gap-5 items-baseline"
              >
                <span className="font-mono tabular-nums text-sm text-[#FACC15]">
                  {reason.number}.
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1.5">{reason.title}</h3>
                  <p className="text-sm text-[#B8C7DC] leading-relaxed">{reason.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
