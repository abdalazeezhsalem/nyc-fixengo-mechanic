import { useSearchParams } from 'react-router-dom';
import { BookingFormSection } from '../components/customer/BookingFormSection';
import { useSiteData } from '../components/customer/SiteLayout';

export function BookingPage() {
  const { services } = useSiteData();
  const [searchParams] = useSearchParams();
  const preselectedServiceId = searchParams.get('service') ?? '';
  const preselectedBoroughHint = searchParams.get('borough') ?? '';

  return (
    <BookingFormSection
      services={services}
      preselectedServiceId={preselectedServiceId}
      preselectedBoroughHint={preselectedBoroughHint}
    />
  );
}
