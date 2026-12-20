import { useState } from 'react';
import { Navbar } from '../components/customer/Navbar';
import { HeroSection } from '../components/customer/HeroSection';
import { WhyChooseUsSection } from '../components/customer/WhyChooseUsSection';
import { ServicesSection } from '../components/customer/ServicesSection';
import { HowItWorksSection } from '../components/customer/HowItWorksSection';
import { AboutSection } from '../components/customer/AboutSection';
import { ServiceAreasSection } from '../components/customer/ServiceAreasSection';
import { TestimonialsSection } from '../components/customer/TestimonialsSection';
import { BookingFormSection } from '../components/customer/BookingFormSection';
import { ContactSection } from '../components/customer/ContactSection';
import { Footer } from '../components/customer/Footer';
import { MobileStickyBar } from '../components/customer/MobileStickyBar';
import { usePublicData } from '../hooks/usePublicData';
import type { ServiceItem } from '../types';

export function CustomerHomePage() {
  const { services, settings, testimonials, isLoading, error, reload } = usePublicData();
  const [preselectedServiceId, setPreselectedServiceId] = useState('');
  const [preselectedBoroughHint, setPreselectedBoroughHint] = useState('');

  const scrollToBooking = () => {
    const el = document.getElementById('booking');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectService = (service: ServiceItem) => {
    setPreselectedServiceId(service.id);
    scrollToBooking();
  };

  const handleSelectBorough = (boroughName: string) => {
    setPreselectedBoroughHint(boroughName);
    scrollToBooking();
  };

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar onBookClick={scrollToBooking} />
      <main>
        <HeroSection settings={settings} onBookClick={scrollToBooking} />
        <WhyChooseUsSection />
        <ServicesSection
          services={services}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
          onSelectService={handleSelectService}
        />
        <HowItWorksSection />
        <AboutSection settings={settings} />
        <ServiceAreasSection settings={settings} onSelectBorough={handleSelectBorough} />
        <TestimonialsSection testimonials={testimonials} onBookClick={scrollToBooking} />
        <BookingFormSection
          services={services}
          preselectedServiceId={preselectedServiceId}
          preselectedBoroughHint={preselectedBoroughHint}
        />
        <ContactSection settings={settings} onBookClick={scrollToBooking} />
      </main>
      <Footer settings={settings} />
      <MobileStickyBar settings={settings} onBookClick={scrollToBooking} />
    </div>
  );
}
