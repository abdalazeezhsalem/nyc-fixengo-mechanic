const STEPS = [
  {
    step: '01',
    title: 'Submit Your Booking Request',
    description:
      'Enter your vehicle details, symptom description, street address, ZIP code, and preferred time window using the form below.',
  },
  {
    step: '02',
    title: 'Confirm Time and Estimate',
    description:
      'The mechanic reviews your request, checks parts availability, and contacts you directly by phone or message to confirm the appointment.',
  },
  {
    step: '03',
    title: 'Mechanic Comes to You',
    description:
      'Your appointment status updates to On The Way. Meet briefly at your parked car to hand over the keys and verify access.',
  },
  {
    step: '04',
    title: 'Repair, Verify, and Wrap Up',
    description:
      'Work is completed on site when safe to do so, followed by a clear summary of what was inspected, replaced, or recommended next.',
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-20 sm:py-24 bg-[#111111] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-14">
          <p className="text-sm font-medium text-[#FACC15] mb-3">How It Works</p>
          <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06]">
            Four Straightforward Steps From Request to Road-Ready.
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
          {STEPS.map((item) => (
            <div key={item.step} className="border-t border-white/20 pt-6">
              <span className="font-mono tabular-nums text-2xl font-semibold text-[#FACC15] block mb-4">
                {item.step}
              </span>
              <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
