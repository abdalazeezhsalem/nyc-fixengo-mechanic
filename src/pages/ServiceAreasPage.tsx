import { useNavigate } from 'react-router-dom';
import { ServiceAreasSection } from '../components/customer/ServiceAreasSection';
import { useSiteData } from '../components/customer/SiteLayout';

export function ServiceAreasPage() {
  const { settings } = useSiteData();
  const navigate = useNavigate();

  const handleSelectBorough = (boroughName: string) => {
    navigate(`/book-now?borough=${encodeURIComponent(boroughName)}`);
  };

  return <ServiceAreasSection settings={settings} onSelectBorough={handleSelectBorough} />;
}
