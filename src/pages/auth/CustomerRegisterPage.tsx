import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SocialAuthButtons } from '../../components/auth/SocialAuthButtons';
import { normalizeApiError } from '../../services/api';
import { USE_MOCK_API } from '../../services/config';

export function CustomerRegisterPage() {
  const { registerCustomer, loginWithGoogle, loginWithFacebook } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const localErrors: Record<string, string> = {};

    if (username.trim().length < 2) localErrors.username = 'Enter a username.';
    if (!firstName.trim()) localErrors.firstName = 'Enter your first name.';
    if (!lastName.trim()) localErrors.lastName = 'Enter your last name.';
    if (!email.trim() || !email.includes('@')) localErrors.email = 'Enter a valid email address.';
    if (password.length < 8) localErrors.password = 'Password must be at least 8 characters.';

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await registerCustomer({
        username,
        firstName,
        lastName,
        email,
        phone,
        password,
      });
      navigate('/my-bookings', { replace: true });
    } catch (err) {
      const normalized = normalizeApiError(err);
      setError(normalized.message);
      if (normalized.fieldErrors) {
        setFieldErrors(normalized.fieldErrors);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-[#0A1628] border border-white/15 px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15] transition-colors';

  return (
    <div className="min-h-screen bg-[#0A1628] text-white flex flex-col justify-center px-5 py-12">
      <div className="w-full max-w-lg mx-auto">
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
              Create Account
            </h1>
            <p className="text-sm text-[#B8C7DC] mt-2">
              Register to track your submitted service bookings across visits. Guest booking remains available anytime.
            </p>
          </div>

          {USE_MOCK_API && (
            <div className="p-3.5 border border-amber-500/40 bg-amber-950/30 text-xs text-amber-200 leading-relaxed">
              Mock API mode is enabled (<span className="font-mono">VITE_USE_MOCK_API=true</span>).
              Set it to <span className="font-mono">false</span> to register against the Django backend.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 bg-red-950/50 border border-red-500/40 text-xs text-red-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <SocialAuthButtons
            disabled={isSubmitting}
            onError={(msg) => setError(msg)}
            onGoogleCredential={async (credential) => {
              setError(null);
              setIsSubmitting(true);
              try {
                await loginWithGoogle(credential);
                navigate('/my-bookings', { replace: true });
              } catch (err) {
                setError(normalizeApiError(err).message);
              } finally {
                setIsSubmitting(false);
              }
            }}
            onFacebookToken={async (accessToken) => {
              setError(null);
              setIsSubmitting(true);
              try {
                await loginWithFacebook(accessToken);
                navigate('/my-bookings', { replace: true });
              } catch (err) {
                setError(normalizeApiError(err).message);
              } finally {
                setIsSubmitting(false);
              }
            }}
          />

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-first-name" className="block text-xs font-medium text-white mb-1.5">
                  First Name *
                </label>
                <input
                  id="reg-first-name"
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    clearFieldError('firstName');
                  }}
                  className={inputClass}
                />
                {fieldErrors.firstName && (
                  <p className="mt-1 text-xs text-red-400">{fieldErrors.firstName}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-last-name" className="block text-xs font-medium text-white mb-1.5">
                  Last Name *
                </label>
                <input
                  id="reg-last-name"
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    clearFieldError('lastName');
                  }}
                  className={inputClass}
                />
                {fieldErrors.lastName && (
                  <p className="mt-1 text-xs text-red-400">{fieldErrors.lastName}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="reg-username" className="block text-xs font-medium text-white mb-1.5">
                Username *
              </label>
              <input
                id="reg-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  clearFieldError('username');
                }}
                className={inputClass}
              />
              {fieldErrors.username && (
                <p className="mt-1 text-xs text-red-400">{fieldErrors.username}</p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-white mb-1.5">
                  Email Address *
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  className={inputClass}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-medium text-white mb-1.5">
                  Phone (Optional)
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearFieldError('phone');
                  }}
                  className={`${inputClass} font-mono tabular-nums`}
                />
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-red-400">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-white mb-1.5">
                Password *
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                placeholder="At least 8 characters"
                className={inputClass}
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-400">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || USE_MOCK_API}
              className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 text-xs text-[#B8C7DC]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#FACC15] hover:text-white font-medium">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
