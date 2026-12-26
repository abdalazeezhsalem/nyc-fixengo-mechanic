import { useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Wrench,
  Calendar,
  Camera,
  Settings,
  ArrowLeft,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { USE_MOCK_API } from '../../services/config';
import { useAuth } from '../../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: ClipboardList },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/services', label: 'Services', icon: Wrench },
  { to: '/admin/calendar', label: 'Calendar', icon: Calendar },
  { to: '/admin/showcase', label: 'Reviews & Gallery', icon: Camera },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

function getBreadcrumbTitle(pathname: string): string {
  const match = ADMIN_NAV.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );
  return match?.label ?? 'Overview';
}

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const pageTitle = getBreadcrumbTitle(location.pathname);

  return (
    <div className="min-h-screen bg-[#0A1628] text-white flex">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#10223D] border-r border-white/10 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between gap-2">
            <Link
              to="/admin"
              className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-white whitespace-nowrap"
            >
              FixNGo
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin sidebar"
              className="lg:hidden p-1.5 text-[#B8C7DC] hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Admin navigation" className="p-3 space-y-1">
            {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0A1628] text-[#FACC15] border border-white/10'
                      : 'text-[#B8C7DC] border border-transparent hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs text-[#B8C7DC] leading-relaxed">
            <p className="text-white font-medium mb-1">
              {USE_MOCK_API ? 'Frontend Mock Adapter' : 'Django REST API'}
            </p>
            <p className="break-all">
              {USE_MOCK_API
                ? 'UI preview uses local sample data.'
                : isAuthenticated
                  ? user?.email || 'Authenticated mechanic session'
                  : 'Connected to live Django REST Framework endpoints.'}
            </p>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-2 text-xs font-medium text-[#B8C7DC] hover:text-red-400 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
          <Link
            to="/"
            className="flex items-center gap-2 text-xs font-medium text-[#FACC15] hover:text-white transition-colors pt-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Customer Website</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-[#0A1628] border-b border-white/10 px-5 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden p-2 -ml-2 text-white border border-white/15 hover:bg-[#10223D] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#B8C7DC] hidden sm:inline">Admin</span>
              <span className="text-[#B8C7DC] hidden sm:inline">/</span>
              <h1 className="font-semibold text-white truncate">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-[#B8C7DC] whitespace-nowrap">
              {USE_MOCK_API ? 'Mock Adapter Active' : 'Live API Mode'}
            </span>
            <Link
              to="/"
              className="px-3.5 py-2 text-xs font-medium text-white border border-white/20 hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap"
            >
              View Site
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
