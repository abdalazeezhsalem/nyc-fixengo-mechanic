import { SafeImage } from '../common/SafeImage';
import { FIXNGO_BRAND } from '../../constants/brand';
import type { BusinessSettings } from '../../types';

interface AboutSectionProps {
  settings: BusinessSettings;
}

const VAN_IMAGE = '/src/assets/images/about_mechanic_van_1797681309083.jpg';

export function AboutSection({ settings }: AboutSectionProps) {
  const hasCustomPhone =
    Boolean(settings.phoneDisplay) && !settings.phoneDisplay.includes('[Placeholder]');
  const phoneDisplay = hasCustomPhone ? settings.phoneDisplay : FIXNGO_BRAND.phoneDisplay;
  const phoneHref = hasCustomPhone && settings.phoneHref ? settings.phoneHref : FIXNGO_BRAND.phoneHref;
  const hasCustomHours =
    Boolean(settings.hoursDisplay) && !settings.hoursDisplay.includes('[Editable]');
  const showBio =
    Boolean(settings.mechanicBioPlaceholder) &&
    !settings.mechanicBioPlaceholder.includes('Replace this profile text');
  const showTitle =
    Boolean(settings.mechanicNamePlaceholder) &&
    !settings.mechanicNamePlaceholder.includes('[Mechanic Name');

  return (
    <section id="about" className="py-20 sm:py-24 bg-[#10223D] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-[380px] sm:h-[460px] lg:h-full w-full overflow-hidden border border-white/10 bg-[#0A1628]">
              <SafeImage
                src={VAN_IMAGE}
                alt="FixNGo mobile auto repair service van parked in New York City"
                fallbackTitle={`${FIXNGO_BRAND.name} Mobile Service`}
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#FACC15] mb-3">About {FIXNGO_BRAND.name}</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-5">
              {FIXNGO_BRAND.mainSlogan}
            </h2>
            <p className="text-base font-semibold text-white mb-4">
              {showTitle ? settings.mechanicNamePlaceholder : 'FixNGo Mobile Technicians'}
            </p>
            <p className="text-base text-[#B8C7DC] leading-relaxed mb-8 max-w-2xl">
              {showBio
                ? settings.mechanicBioPlaceholder
                : 'Skilled, certified & experienced technicians bringing professional car care directly to your home, office, or roadside across all five New York City boroughs. We service both diesel and gasoline vehicles—all makes and models.'}
            </p>

            <dl className="grid sm:grid-cols-2 gap-6 pt-6 border-t border-white/10">
              <div>
                <dt className="text-xs text-[#B8C7DC] mb-1">Vehicles Served</dt>
                <dd className="text-sm font-medium text-white">
                  Diesel &amp; Gasoline · All Makes &amp; Models
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#B8C7DC] mb-1">Service Areas</dt>
                <dd className="text-sm font-medium text-white">
                  {FIXNGO_BRAND.boroughCountLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#B8C7DC] mb-1">Scheduling</dt>
                <dd className="text-sm font-medium text-white tabular-nums">
                  {hasCustomHours ? settings.hoursDisplay : 'Flexible Scheduling'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#B8C7DC] mb-1">Direct Line &amp; Web</dt>
                <dd className="text-sm font-medium text-white tabular-nums flex flex-wrap items-center gap-x-2">
                  <a
                    href={`tel:${phoneHref}`}
                    className="font-mono hover:text-[#FACC15] transition-colors"
                  >
                    {phoneDisplay}
                  </a>
                  <span className="text-[#B8C7DC]">·</span>
                  <a
                    href={FIXNGO_BRAND.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FACC15] transition-colors"
                  >
                    {FIXNGO_BRAND.websiteLabel}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
