import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { normalizeApiError } from '../../services/api';
import { USE_MOCK_API } from '../../services/config';

export function AdminLoginPage() {
  const { user, isAuthenticated, isLoading, login, authNotice, clearAuthNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
  const redirectTarget = fromPath && fromPath.startsWith('/admin') ? fromPath : '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!USE_MOCK_API && !isLoading && isAuthenticated && user?.role === 'MECHANIC') {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearAuthNotice();

    if (!email.trim() || !password) {
      setError('Enter both your mechanic email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-[#0A1628] border border-white/15 px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15] transition-colors';

  return (
    <div className="min-h-screen bg-[#0A1628] text-white flex flex-col justify-center px-5 py-12">
      <div className="w-full max-w-md mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#B8C7DC] hover:text-[#FACC15] transition-colors mb-8"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Customer Website</span>
        </Link>

        <div className="bg-[#10223D] border border-white/10 p-7 sm:p-8 space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FACC15] mb-2">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mechanic Portal</span>
            </div>
            <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-white">
              Admin Sign In
            </h1>
            <p className="text-sm text-[#B8C7DC] mt-2">
              Sign in with an authorized mechanic account to manage incoming bookings and dispatch statuses.
            </p>
          </div>

          {USE_MOCK_API && (
            <div className="p-3.5 border border-amber-500/40 bg-amber-950/30 text-xs text-amber-200 leading-relaxed">
              Mock API mode is enabled (<span className="font-mono">VITE_USE_MOCK_API=true</span>).
              You can open the{' '}
              <Link to="/admin" className="underline text-[#FACC15]">
                preview dashboard
              </Link>{' '}
              directly, or set <span className="font-mono">VITE_USE_MOCK_API=false</span> for live JWT login.
            </div>
          )}

          {(error || authNotice) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 bg-red-950/50 border border-red-500/40 text-xs text-red-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error || authNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-white mb-1.5">
                Mechanic Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mechanic@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-white mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || USE_MOCK_API}
              className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isSubmitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 text-xs text-[#B8C7DC]">
            Looking for your service history?{' '}
            <Link to="/login" className="text-white hover:text-[#FACC15] font-medium">
              Customer sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
