import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AboutSection } from '../components/customer/AboutSection';
import { WhyChooseUsSection } from '../components/customer/WhyChooseUsSection';
import { useSiteData } from '../components/customer/SiteLayout';

export function AboutPage() {
  const { settings } = useSiteData();

  return (
    <>
      <AboutSection settings={settings} />
      <WhyChooseUsSection />

      <section className="py-14 bg-[#10223D]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-white mb-1">
              Ready to Schedule On-Site Service?
            </h2>
            <p className="text-sm text-[#B8C7DC]">
              Professional car care at your home, office, or on the road across all five boroughs.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/book-now"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors whitespace-nowrap"
            >
              <span>Book Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/services"
              className="px-6 py-3 text-sm font-semibold text-white border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
            >
              View Services
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
