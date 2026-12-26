import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SocialAuthButtons } from '../../components/auth/SocialAuthButtons';
import { normalizeApiError } from '../../services/api';
import { USE_MOCK_API } from '../../services/config';

export function CustomerLoginPage() {
  const { loginCustomer, loginWithGoogle, loginWithFacebook, authNotice, clearAuthNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
  const redirectTarget = fromPath && !fromPath.startsWith('/admin') ? fromPath : '/my-bookings';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearAuthNotice();

    if (!email.trim() || !password) {
      setError('Enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await loginCustomer(email, password);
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
          <span>Back to FixNGo</span>
        </Link>

        <div className="bg-[#10223D] border border-white/10 p-7 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#FACC15] mb-2">Customer Account</p>
            <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-white">
              Sign In
            </h1>
            <p className="text-sm text-[#B8C7DC] mt-2">
              View your booking history and link new service requests to your account.
            </p>
          </div>

          {USE_MOCK_API && (
            <div className="p-3.5 border border-amber-500/40 bg-amber-950/30 text-xs text-amber-200 leading-relaxed">
              Mock API mode is enabled (<span className="font-mono">VITE_USE_MOCK_API=true</span>).
              Set it to <span className="font-mono">false</span> to sign in against the Django backend.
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

          <SocialAuthButtons
            disabled={isSubmitting}
            onError={(msg) => setError(msg)}
            onGoogleCredential={async (credential) => {
              setError(null);
              clearAuthNotice();
              setIsSubmitting(true);
              try {
                await loginWithGoogle(credential);
                navigate(redirectTarget, { replace: true });
              } catch (err) {
                setError(normalizeApiError(err).message);
              } finally {
                setIsSubmitting(false);
              }
            }}
            onFacebookToken={async (accessToken) => {
              setError(null);
              clearAuthNotice();
              setIsSubmitting(true);
              try {
                await loginWithFacebook(accessToken);
                navigate(redirectTarget, { replace: true });
              } catch (err) {
                setError(normalizeApiError(err).message);
              } finally {
                setIsSubmitting(false);
              }
            }}
          />

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="customer-email" className="block text-xs font-medium text-white mb-1.5">
                Email Address
              </label>
              <input
                id="customer-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="customer-password" className="block text-xs font-medium text-white mb-1.5">
                Password
              </label>
              <input
                id="customer-password"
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
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-[#B8C7DC]">
            <p>
              New customer?{' '}
              <Link to="/register" className="text-[#FACC15] hover:text-white font-medium">
                Create an account
              </Link>
            </p>
            <p>
              Are you a mechanic?{' '}
              <Link to="/admin/login" className="text-white hover:text-[#FACC15] font-medium">
                Mechanic sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
