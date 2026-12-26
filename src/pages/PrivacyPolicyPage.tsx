import { Link } from 'react-router-dom';
import { FIXNGO_BRAND } from '../constants/brand';

export function PrivacyPolicyPage() {
  return (
    <section className="py-16 sm:py-20 bg-[#0A1628] text-white">
      <div className="max-w-3xl mx-auto px-5 sm:px-8 space-y-6">
        <div>
          <p className="text-xs font-medium text-[#FACC15] mb-2">Legal</p>
          <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white">
            Privacy Policy
          </h1>
          <p className="text-xs text-[#B8C7DC] mt-2">Last updated: December 26, 2026</p>
        </div>

        <div className="space-y-5 text-sm text-[#DCE6F2] leading-relaxed bg-[#10223D] border border-white/10 p-6 sm:p-8">
          <p>
            {FIXNGO_BRAND.name} respects your privacy. This policy explains what information we
            collect when you book a mobile auto repair service, create an account, sign in with
            Google or Facebook, or post a customer review.
          </p>

          <div>
            <h2 className="text-base font-semibold text-white mb-2">Information We Collect</h2>
            <p>
              When you submit a booking or register an account, we collect your name, email
              address, phone number (if provided), vehicle details, service address, and preferred
              appointment time. If you sign in with Google or Facebook, we receive your name and
              verified email address to create or access your customer account.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white mb-2">How We Use Your Information</h2>
            <p>
              We use your information strictly to schedule and perform mobile automotive repair
              services, let you view your booking history, and display public customer reviews you
              choose to submit. We do not sell your personal information to third parties.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white mb-2">Account &amp; Data Deletion</h2>
            <p>
              You may request deletion of your customer account, reviews, or booking data at any
              time by calling or messaging us at{' '}
              <a
                href={`tel:${FIXNGO_BRAND.phoneHref}`}
                className="text-[#FACC15] hover:underline font-mono"
              >
                {FIXNGO_BRAND.phoneDisplay}
              </a>
              .
            </p>
          </div>

          <div className="pt-4 border-t border-white/10">
            <Link to="/" className="text-xs font-semibold text-[#FACC15] hover:text-white">
              ← Back to {FIXNGO_BRAND.name}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
