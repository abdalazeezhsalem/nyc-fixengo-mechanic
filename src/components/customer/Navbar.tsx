import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { FIXNGO_BRAND } from '../../constants/brand';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services', end: false },
  { to: '/about', label: 'About Us', end: false },
  { to: '/service-areas', label: 'Service Areas', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, role, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#0A1628]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-6">
        {/* Zone 1: Brand wordmark */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FACC15]"
        >
          {FIXNGO_BRAND.name}
        </Link>

        {/* Zone 2: Primary multi-page navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-4 lg:gap-7 text-xs lg:text-sm font-medium"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#FACC15] ${
                  isActive
                    ? 'text-[#FACC15] border-[#FACC15]'
                    : 'text-[#B8C7DC] border-transparent hover:text-white hover:border-white/30'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Auth link + prominent Book Now button */}
        <div className="flex items-center gap-4 shrink-0">
          {isAuthenticated && role === 'CUSTOMER' && (
            <>
              <Link
                to="/my-bookings"
                className="hidden md:inline-flex text-xs font-medium text-white hover:text-[#FACC15] transition-colors whitespace-nowrap"
              >
                My Bookings
              </Link>
              <button
                type="button"
                onClick={logout}
                className="hidden md:inline-flex text-xs font-medium text-[#B8C7DC] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign Out
              </button>
            </>
          )}
          {isAuthenticated && role === 'MECHANIC' && (
            <Link
              to="/admin"
              className="hidden md:inline-flex text-xs font-medium text-white hover:text-[#FACC15] transition-colors whitespace-nowrap"
            >
              Dashboard
            </Link>
          )}
          {!isAuthenticated && (
            <Link
              to="/login"
              className="hidden md:inline-flex text-xs font-medium text-[#B8C7DC] hover:text-white transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
          )}

          <NavLink
            to="/book-now"
            className={({ isActive }) =>
              `hidden md:inline-flex items-center justify-center px-4 lg:px-6 py-2.5 lg:py-3 text-xs lg:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] ${
                isActive
                  ? 'bg-white text-[#0A1628]'
                  : 'bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308]'
              }`
            }
          >
            Book Now
          </NavLink>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center h-10 w-10 text-white border border-white/15 hover:bg-[#10223D] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#0A1628] border-b border-white/10 px-5 py-4 flex flex-col gap-1"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `py-3 text-base font-medium border-b border-white/5 transition-colors ${
                  isActive ? 'text-[#FACC15]' : 'text-[#B8C7DC] hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          {isAuthenticated && role === 'CUSTOMER' && (
            <>
              <Link
                to="/my-bookings"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-base font-medium text-white hover:text-[#FACC15] border-b border-white/5 transition-colors"
              >
                My Bookings
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="py-3 text-left text-base font-medium text-[#B8C7DC] hover:text-white border-b border-white/5 transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </>
          )}
          {isAuthenticated && role === 'MECHANIC' && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 text-base font-medium text-white hover:text-[#FACC15] border-b border-white/5 transition-colors"
            >
              Mechanic Dashboard
            </Link>
          )}
          {!isAuthenticated && (
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 text-base font-medium text-white hover:text-[#FACC15] border-b border-white/5 transition-colors"
            >
              Sign In
            </Link>
          )}
          <Link
            to="/book-now"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-3 w-full py-3 text-center text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors"
          >
            Book Now
          </Link>
        </nav>
      )}
    </header>
  );
}
