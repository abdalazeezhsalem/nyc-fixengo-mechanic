import { Outlet, useOutletContext } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileStickyBar } from './MobileStickyBar';
import { usePublicData } from '../../hooks/usePublicData';
import type {
  BusinessSettings,
  RepairPhotoItem,
  ServiceItem,
  TestimonialItem,
} from '../../types';

export interface PublicSiteContext {
  services: ServiceItem[];
  settings: BusinessSettings;
  testimonials: TestimonialItem[];
  gallery: RepairPhotoItem[];
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

export function useSiteData() {
  return useOutletContext<PublicSiteContext>();
}

export function SiteLayout() {
  const publicData = usePublicData();

  return (
    <div className="min-h-screen flex flex-col bg-[#0A1628] text-white">
      <Navbar />
      <main className="flex-1">
        <Outlet context={publicData} />
      </main>
      <Footer settings={publicData.settings} />
      <MobileStickyBar settings={publicData.settings} />
    </div>
  );
}
