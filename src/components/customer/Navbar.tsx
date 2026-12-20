import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavbarProps {
  onBookClick: () => void;
}

const NAV_LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#about', label: 'About' },
  { href: '#areas', label: 'Areas' },
  { href: '#contact', label: 'Contact' },
];

export function Navbar({ onBookClick }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, role, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#111111]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-6">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FACC15]"
        >
          NYC MOBILE MECHANIC
        </a>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#A3A3A3]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#FACC15] focus-visible:outline-2 focus-visible:outline-[#FACC15]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Auth link + primary action */}
        <div className="flex items-center gap-3 shrink-0">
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
                className="hidden md:inline-flex text-xs font-medium text-[#A3A3A3] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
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
              className="hidden md:inline-flex text-xs font-medium text-[#A3A3A3] hover:text-white transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={onBookClick}
            className="hidden md:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            Book Service
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center h-10 w-10 text-white border border-white/15 hover:bg-[#1C1C1C] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation dropdown */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#111111] border-b border-white/10 px-5 py-4 flex flex-col gap-1"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 text-base font-medium text-[#A3A3A3] hover:text-white border-b border-white/5 transition-colors"
            >
              {link.label}
            </a>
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
                className="py-3 text-left text-base font-medium text-[#A3A3A3] hover:text-white border-b border-white/5 transition-colors cursor-pointer"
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
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onBookClick();
            }}
            className="mt-3 w-full py-3 text-sm font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] transition-colors cursor-pointer"
          >
            Book a Service
          </button>
        </nav>
      )}
    </header>
  );
}
