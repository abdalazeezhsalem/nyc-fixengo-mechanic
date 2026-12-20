import { SafeImage } from '../common/SafeImage';
import type { BusinessSettings } from '../../types';

interface AboutSectionProps {
  settings: BusinessSettings;
}

const VAN_IMAGE = '/src/assets/images/about_mechanic_van_1797681309083.jpg';

export function AboutSection({ settings }: AboutSectionProps) {
  return (
    <section id="about" className="py-20 sm:py-24 bg-[#1C1C1C] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-[380px] sm:h-[460px] lg:h-full w-full overflow-hidden border border-white/10 bg-[#111111]">
              <SafeImage
                src={VAN_IMAGE}
                alt="Organized mobile mechanic service van parked on a New York City avenue at dusk"
                fallbackTitle="Mobile Service Rig"
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#FACC15] mb-3">About the Mechanic</p>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06] mb-5">
              Independent Service, Equipped Like a Compact Shop.
            </h2>
            <p className="text-base font-semibold text-white mb-4">
              {settings.mechanicNamePlaceholder}
            </p>
            <p className="text-base text-[#A3A3A3] leading-relaxed mb-8 max-w-2xl">
              {settings.mechanicBioPlaceholder}
            </p>

            <dl className="grid sm:grid-cols-2 gap-6 pt-6 border-t border-white/10">
              <div>
                <dt className="text-xs text-[#A3A3A3] mb-1">Base Location</dt>
                <dd className="text-sm font-medium text-white">{settings.baseLocation}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#A3A3A3] mb-1">Operating Hours</dt>
                <dd className="text-sm font-medium text-white tabular-nums">
                  {settings.hoursDisplay}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A3A3A3] mb-1">Credentials &amp; Licenses</dt>
                <dd className="text-sm font-medium text-white">
                  Editable placeholder — add verified certs only
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A3A3A3] mb-1">Service Guarantees</dt>
                <dd className="text-sm font-medium text-white">
                  Editable placeholder — define real warranty terms
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
