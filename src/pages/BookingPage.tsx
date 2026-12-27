import { useSearchParams } from 'react-router-dom';
import { BookingFormSection } from '../components/customer/BookingFormSection';
import { useSiteData } from '../components/customer/SiteLayout';

export function BookingPage() {
  const { services, settings } = useSiteData();
  const [searchParams] = useSearchParams();
  const preselectedServiceId = searchParams.get('service') ?? '';
  const preselectedBoroughHint = searchParams.get('borough') ?? '';

  return (
    <BookingFormSection
      services={services}
      settings={settings}
      preselectedServiceId={preselectedServiceId}
      preselectedBoroughHint={preselectedBoroughHint}
    />
  );
}
