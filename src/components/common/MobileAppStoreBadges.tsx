'use client';

import { toast } from 'sonner';

export const LEORANK_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.9tex.leorankgg';

export const LEORANK_APP_STORE_URL =
  'https://apps.apple.com/vn/app/e-safety/id1539317526';

interface MobileAppStoreBadgesProps {
  size?: 'sm' | 'md';
  className?: string;
}

function AppleLogoSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.09-.52 2.72-1.3z" />
    </svg>
  );
}

function GooglePlayLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#00C3FF"
        d="M3.609 1.814 13.792 12 3.61 22.186a1.73 1.73 0 0 1-.61-1.325V3.139c0-.517.226-.982.609-1.325Z"
      />
      <path
        fill="#00F076"
        d="M17.207 8.586 13.792 12 3.609 1.814c.42-.374 1.043-.474 1.593-.163l12.005 6.935Z"
      />
      <path
        fill="#FF3A44"
        d="M17.207 15.414 5.202 22.349c-.55.311-1.173.211-1.593-.163L13.792 12l3.415 3.414Z"
      />
      <path
        fill="#FFC900"
        d="m20.391 10.427-3.184-1.841L13.792 12l3.415 3.414 3.184-1.841c.812-.47.812-1.676 0-2.146Z"
      />
    </svg>
  );
}

export default function MobileAppStoreBadges({
  size = 'md',
  className = '',
}: MobileAppStoreBadgesProps) {
  const isSmall = size === 'sm';

  const cardSizeClass = isSmall
    ? 'h-[44px] px-3.5 rounded-xl gap-2.5 min-w-[148px]'
    : 'h-[54px] px-4 sm:px-5 rounded-xl gap-3 min-w-[176px]';

  const iconSizeClass = isSmall ? 'w-5 h-5' : 'w-6 h-6';
  const topLabelClass = isSmall ? 'text-[9px] leading-tight' : 'text-[10px] leading-tight';
  const mainLabelClass = isSmall
    ? 'text-[14px] leading-tight font-semibold tracking-tight'
    : 'text-[17px] leading-tight font-semibold tracking-tight';

  const handleComingSoon = (store: 'App Store' | 'Google Play') => {
    toast.info(`Ứng dụng LEORANK GG đang được phát triển và sẽ sớm có mặt trên ${store}`);
  };

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {/* App Store Badge */}
      <button
        type="button"
        onClick={() => handleComingSoon('App Store')}
        aria-label="Download on the App Store"
        className={`inline-flex items-center justify-center flex-1 sm:flex-initial whitespace-nowrap shrink-0 cursor-pointer bg-black text-white border border-white/20 hover:border-white/45 hover:bg-zinc-950 transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/40 ${cardSizeClass}`}
      >
        <AppleLogoSvg className={`${iconSizeClass} shrink-0 -mt-0.5`} />
        <div className="flex flex-col text-left">
          <span className={`${topLabelClass} text-zinc-200 font-medium`}>
            Download on the
          </span>
          <span className={mainLabelClass}>App Store</span>
        </div>
      </button>

      {/* Google Play Badge */}
      <button
        type="button"
        onClick={() => handleComingSoon('Google Play')}
        aria-label="Get it on Google Play"
        className={`inline-flex items-center justify-center flex-1 sm:flex-initial whitespace-nowrap shrink-0 cursor-pointer bg-white text-zinc-950 border border-white/30 hover:bg-zinc-100 transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/30 ${cardSizeClass}`}
      >
        <GooglePlayLogoSvg className={`${iconSizeClass} shrink-0`} />
        <div className="flex flex-col text-left">
          <span className={`${topLabelClass} text-zinc-700 font-semibold uppercase tracking-wide`}>
            GET IT ON
          </span>
          <span className={mainLabelClass}>Google Play</span>
        </div>
      </button>
    </div>
  );
}
