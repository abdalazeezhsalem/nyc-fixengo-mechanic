import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ServicesSection } from '../components/customer/ServicesSection';
import { useSiteData } from '../components/customer/SiteLayout';
import type { ServiceItem } from '../types';

export function ServicesPage() {
  const { services, isLoading, error, reload } = useSiteData();
  const navigate = useNavigate();

  const handleSelectService = (service: ServiceItem) => {
    navigate(`/book-now?service=${encodeURIComponent(service.id)}`);
  };

  return (
    <>
      <ServicesSection
        services={services}
        isLoading={isLoading}
        error={error}
        onRetry={reload}
        onSelectService={handleSelectService}
      />

      <section className="py-14 bg-[#0A1628]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-white mb-1">
              Need a Repair Not Listed Above?
            </h2>
            <p className="text-sm text-[#B8C7DC]">
              Request a mobile appointment and describe your vehicle issue—diesel or gasoline.
            </p>
          </div>
          <Link
            to="/book-now"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Book Now</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
