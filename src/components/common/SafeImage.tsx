import { useState } from 'react';
import { Wrench } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#1C1C1C] border border-white/10 text-[#A3A3A3] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Wrench className="h-8 w-8 text-[#FACC15]/70 mb-2" aria-hidden="true" />
        <span className="text-sm font-medium text-white/80">
          {fallbackTitle ?? 'NYC Mobile Mechanic'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
