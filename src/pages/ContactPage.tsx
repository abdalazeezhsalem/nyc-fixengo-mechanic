import { useNavigate } from 'react-router-dom';
import { ContactSection } from '../components/customer/ContactSection';
import { useSiteData } from '../components/customer/SiteLayout';

export function ContactPage() {
  const { settings } = useSiteData();
  const navigate = useNavigate();

  return <ContactSection settings={settings} onBookClick={() => navigate('/book-now')} />;
}
