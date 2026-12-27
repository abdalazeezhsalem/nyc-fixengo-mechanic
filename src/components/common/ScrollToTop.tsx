import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'FixNGo — WE FIX IT. YOU DRIVE IT. | Mobile Auto Repair NYC',
  '/services': 'Services | FixNGo Mobile Auto Repair NYC',
  '/about': 'About Us | FixNGo Mobile Auto Repair NYC',
  '/service-areas': 'NYC Service Areas | FixNGo Mobile Auto Repair',
  '/contact': 'Contact FixNGo | Call 646-823-0870',
  '/book-now': 'Book a Mobile Mechanic | FixNGo NYC',
  '/login': 'Sign In | FixNGo',
  '/register': 'Create Account | FixNGo',
  '/my-bookings': 'My Bookings | FixNGo',
  '/privacy': 'Privacy Policy | FixNGo',
  '/admin/login': 'Mechanic Portal Sign In | FixNGo',
};

export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const title =
      ROUTE_TITLES[pathname] ??
      (pathname.startsWith('/admin')
        ? 'Mechanic Dashboard | FixNGo'
        : 'FixNGo — Mobile Auto Repair NYC');
    document.title = title;

    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}
