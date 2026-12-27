import { Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FIXNGO_BRAND } from '../../constants/brand';

const SHOP_DOWNSIDES = [
  'Paying for a tow truck or driving an unsafe car',
  'Waiting hours in a shop lobby or losing your workday',
  'Leaving your keys overnight without clear timelines',
  'Hidden shop fees added onto the final invoice',
];

const FIXNGO_ADVANTAGES = [
  'Zero towing fees — we come to your home, office, or curbside',
  'Keep working or relaxing while repairs happen outside',
  'Clear quote confirmed by your vehicle before work begins',
  'Diesel & gasoline diagnostics and repairs across all 5 NYC boroughs',
];

export function MobileVsShopSection() {
  return (
    <section className="py-16 sm:py-20 bg-[#0A1628] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#FACC15] mb-2">Why Mobile Repair</p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Skip the Tow Truck and the Repair Shop Waiting Room.
            </h2>
          </div>
          <Link
            to="/book-now"
            className="text-sm font-semibold text-[#FACC15] hover:text-white transition-colors whitespace-nowrap"
          >
            Book on-site service →
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#10223D]/60 border border-white/10 p-6 sm:p-8 space-y-5">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#B8C7DC] mb-1">
                Traditional Auto Shop
              </p>
              <h3 className="text-xl font-semibold text-white">Towing, Waiting &amp; Delays</h3>
            </div>
            <ul className="space-y-3.5 text-sm text-[#B8C7DC]">
              {SHOP_DOWNSIDES.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <X className="h-4 w-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#10223D] border border-[#FACC15]/50 p-6 sm:p-8 space-y-5">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#FACC15] mb-1">
                {FIXNGO_BRAND.name} Mobile Dispatch
              </p>
              <h3 className="text-xl font-semibold text-white">On-Site Car Care at Your Door</h3>
            </div>
            <ul className="space-y-3.5 text-sm text-[#DCE6F2]">
              {FIXNGO_ADVANTAGES.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
