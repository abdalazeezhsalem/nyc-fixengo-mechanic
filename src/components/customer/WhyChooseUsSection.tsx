const REASONS = [
  {
    number: '01',
    title: 'Skip the Tow Truck and Waiting Room',
    description:
      'Appointments happen right where your car is parked—curbside, residential driveway, or private parking lot—saving hours of shop drop-off coordination.',
  },
  {
    number: '02',
    title: 'Speak Directly With the Mechanic',
    description:
      'No call centers or service advisors. Discuss symptoms, photos, and parts options directly with the technician inspecting your vehicle.',
  },
  {
    number: '03',
    title: 'Clear Scope Before Work Begins',
    description:
      'Receive a diagnostic summary and parts/labor estimate for your approval before repairs move forward. If a job requires a hydraulic lift, we tell you upfront.',
  },
  {
    number: '04',
    title: 'Equipped for Common Street Repairs',
    description:
      'Our mobile service setup carries diagnostic scanners, torque wrenches, battery testers, jacks, and specialty hand tools suited for on-site maintenance.',
  },
];

export function WhyChooseUsSection() {
  return (
    <section className="py-20 sm:py-24 bg-[#111111] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#FACC15] mb-3">Why Choose Mobile Service</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-5">
              Built Around How New York City Actually Drives.
            </h2>
            <p className="text-base text-[#A3A3A3] leading-relaxed max-w-md">
              Tight parking, busy schedules, and unexpected no-starts make traditional repair
              shops inconvenient. Mobile service brings routine repairs and diagnostics straight
              to your block.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-white/10 border-t border-b border-white/10">
            {REASONS.map((reason) => (
              <div
                key={reason.number}
                className="py-6 sm:py-7 grid sm:grid-cols-[56px_1fr] gap-2 sm:gap-5 items-baseline"
              >
                <span className="font-mono tabular-nums text-sm text-[#FACC15]">
                  {reason.number}.
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1.5">{reason.title}</h3>
                  <p className="text-sm text-[#A3A3A3] leading-relaxed">{reason.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
