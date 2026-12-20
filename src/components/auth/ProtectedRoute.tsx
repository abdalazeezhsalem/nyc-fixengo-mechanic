import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { USE_MOCK_API } from '../../services/config';
import type { UserRole } from '../../types';

interface ProtectedRouteProps {
  allowedRole: UserRole;
  children: ReactNode;
}

export function ProtectedRoute({ allowedRole, children }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const location = useLocation();

  // Preserve open mock preview access only when explicitly opted into mock mode.
  if (USE_MOCK_API && allowedRole === 'MECHANIC') {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-[#111111] text-[#A3A3A3] flex items-center justify-center gap-2.5 text-sm"
      >
        <Loader2 className="h-4 w-4 animate-spin text-[#FACC15]" aria-hidden="true" />
        <span>Verifying session...</span>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    const loginPath = allowedRole === 'MECHANIC' ? '/admin/login' : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (user.role !== allowedRole) {
    const ownPortalPath = user.role === 'MECHANIC' ? '/admin' : '/my-bookings';
    const ownPortalLabel = user.role === 'MECHANIC' ? 'Go to Mechanic Dashboard' : 'Go to My Bookings';

    return (
      <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md bg-[#1C1C1C] border border-white/10 p-8 text-center space-y-5">
          <div className="mx-auto w-11 h-11 bg-[#111111] border border-red-500/40 flex items-center justify-center text-red-400">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white tracking-tight">
              Access Restricted
            </h1>
            <p className="text-sm text-[#A3A3A3] mt-2 leading-relaxed">
              This section is restricted to {allowedRole === 'MECHANIC' ? 'mechanic' : 'customer'} accounts.
              You are currently signed in as a {user.role === 'MECHANIC' ? 'mechanic' : 'customer'}.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              to={ownPortalPath}
              className="w-full py-2.5 text-sm font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] transition-colors"
            >
              {ownPortalLabel}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="w-full py-2.5 text-sm font-medium text-white border border-white/15 hover:border-[#FACC15] transition-colors cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 text-xs text-[#A3A3A3] hover:text-white pt-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
