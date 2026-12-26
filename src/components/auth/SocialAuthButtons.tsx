import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FACEBOOK_APP_ID, GOOGLE_CLIENT_ID, USE_MOCK_API } from '../../services/config';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: Record<string, string | number>
          ) => void;
        };
      };
    };
    fbAsyncInit?: () => void;
    FB?: {
      init: (config: {
        appId: string;
        cookie: boolean;
        xfbml: boolean;
        version: string;
      }) => void;
      login: (
        callback: (response: { authResponse?: { accessToken?: string } }) => void,
        options?: { scope?: string }
      ) => void;
    };
  }
}

interface SocialAuthButtonsProps {
  onGoogleCredential: (credential: string) => Promise<void>;
  onFacebookToken: (accessToken: string) => Promise<void>;
  onError: (message: string) => void;
  disabled?: boolean;
}

function loadScriptOnce(id: string, src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Script failed to load.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        resolve();
      },
      { once: true }
    );
    script.addEventListener('error', () => reject(new Error('Script failed to load.')), {
      once: true,
    });
    document.head.appendChild(script);
  });
}

export function SocialAuthButtons({
  onGoogleCredential,
  onFacebookToken,
  onError,
  disabled = false,
}: SocialAuthButtonsProps) {
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const [googleReady, setGoogleReady] = useState(false);
  const [fbReady, setFbReady] = useState(false);
  const [fbLoading, setFbLoading] = useState(false);

  const googleCallbackRef = useRef(onGoogleCredential);
  const errorCallbackRef = useRef(onError);
  googleCallbackRef.current = onGoogleCredential;
  errorCallbackRef.current = onError;

  const hasAnyProvider = Boolean(GOOGLE_CLIENT_ID || FACEBOOK_APP_ID);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || USE_MOCK_API) return;
    let cancelled = false;

    loadScriptOnce('google-gis-sdk', 'https://accounts.google.com/gsi/client')
      .then(() => {
        if (cancelled) return;
        const gsi = window.google?.accounts?.id;
        if (!gsi || !googleButtonRef.current) return;
        gsi.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (!response.credential) {
              errorCallbackRef.current('Google sign-in did not return a credential.');
              return;
            }
            void googleCallbackRef.current(response.credential);
          },
        });
        googleButtonRef.current.innerHTML = '';
        gsi.renderButton(googleButtonRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: 340,
        });
        setGoogleReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          errorCallbackRef.current('Unable to load Google sign-in right now.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!FACEBOOK_APP_ID || USE_MOCK_API) return;
    let cancelled = false;

    const initFb = () => {
      if (cancelled || !window.FB) return;
      window.FB.init({
        appId: FACEBOOK_APP_ID,
        cookie: false,
        xfbml: false,
        version: 'v21.0',
      });
      setFbReady(true);
    };

    window.fbAsyncInit = initFb;
    loadScriptOnce('facebook-jssdk', 'https://connect.facebook.net/en_US/sdk.js')
      .then(() => {
        if (window.FB) initFb();
      })
      .catch(() => {
        if (!cancelled) {
          errorCallbackRef.current('Unable to load Facebook sign-in right now.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!hasAnyProvider || USE_MOCK_API) {
    return null;
  }

  const handleFacebookClick = () => {
    if (!window.FB || disabled || fbLoading) return;
    setFbLoading(true);
    window.FB.login(
      (response) => {
        const token = response.authResponse?.accessToken;
        if (!token) {
          setFbLoading(false);
          return;
        }
        void onFacebookToken(token).finally(() => setFbLoading(false));
      },
      { scope: 'public_profile,email' }
    );
  };

  return (
    <div className="space-y-3">
      {GOOGLE_CLIENT_ID && (
        <div className="flex justify-center min-h-[40px]">
          <div ref={googleButtonRef} className={googleReady ? 'w-full flex justify-center' : 'hidden'} />
          {!googleReady && (
            <div className="w-full h-10 bg-white/5 border border-white/10 animate-pulse" />
          )}
        </div>
      )}

      {FACEBOOK_APP_ID && (
        <button
          type="button"
          onClick={handleFacebookClick}
          disabled={!fbReady || disabled || fbLoading}
          className="w-full h-10 inline-flex items-center justify-center gap-2.5 bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {fbLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          )}
          <span>Continue with Facebook</span>
        </button>
      )}

      <div className="relative py-2 flex items-center">
        <div className="flex-grow border-t border-white/10" />
        <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[#B8C7DC]">
          or continue with email
        </span>
        <div className="flex-grow border-t border-white/10" />
      </div>
    </div>
  );
}
