import { Link } from 'react-router-dom';
import type { BusinessSettings } from '../../types';

interface FooterProps {
  settings: BusinessSettings;
}

export function Footer({ settings }: FooterProps) {
  return (
    <footer className="bg-[#111111] pt-14 pb-24 md:pb-14">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          <div className="lg:col-span-2">
            <p className="font-[family-name:var(--font-display)] text-2xl font-bold text-white tracking-tight mb-2">
              NYC MOBILE MECHANIC
            </p>
            <p className="text-xs text-[#FACC15] font-medium mb-4">{settings.slogan}</p>
            <p className="text-sm text-[#A3A3A3] max-w-sm leading-relaxed">
              On-location automotive diagnostics, maintenance, and repair booking platform
              architected for a standalone Django REST Framework backend.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-white mb-4">Navigation</p>
            <ul className="space-y-2.5 text-sm text-[#A3A3A3]">
              <li><a href="#services" className="hover:text-white transition-colors">Automotive Services</a></li>
              <li><a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a></li>
              <li><a href="#about" className="hover:text-white transition-colors">About the Mechanic</a></li>
              <li><a href="#areas" className="hover:text-white transition-colors">Service Areas</a></li>
              <li><a href="#booking" className="hover:text-white transition-colors">Book a Service</a></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-white mb-4">Operations</p>
            <ul className="space-y-2.5 text-sm text-[#A3A3A3]">
              <li>
                <Link to="/admin" className="text-[#FACC15] hover:text-white transition-colors">
                  Admin Dashboard UI
                </Link>
              </li>
              <li><a href="#contact" className="hover:text-white transition-colors">Contact Details</a></li>
              <li className="text-xs pt-2 font-mono tabular-nums">{settings.phoneDisplay}</li>
              <li className="text-xs break-all">{settings.email}</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#A3A3A3]">
          <p>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</p>
          <p>React + TypeScript frontend · Ready for Django REST API</p>
        </div>
      </div>
    </footer>
  );
}
