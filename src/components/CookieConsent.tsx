'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/lib/i18n';
import { Cookie, Check, X } from 'lucide-react';

// Các trang xác thực tuyệt đối KHÔNG hiển thị banner Cookie để tránh làm vỡ UI form
const EXCLUDED_COOKIE_ROUTES = [
  '/login',
  '/register',
  '/forgot-password',
  '/verify-otp',
  '/reset-password',
  '/change-password',
  '/google-callback',
  '/banned',
  '/maintenance',
];

export default function CookieConsent() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const { t } = useLanguage();

  const isExcludedRoute = EXCLUDED_COOKIE_ROUTES.some((route) => pathname?.startsWith(route));

  useEffect(() => {
    if (typeof window === 'undefined' || isExcludedRoute) return;

    // Kiểm tra đã chấp thuận cookie trước đó chưa
    const consent = localStorage.getItem('cookie_consent');
    if (!consent) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 2500); // Trì hoãn 2.5s để người dùng không bị làm phiền ngay lập tức
      return () => clearTimeout(timer);
    }
  }, [isExcludedRoute]);

  const handleAccept = () => {
    try {
      localStorage.setItem('cookie_consent', 'true');
      document.cookie = 'cookie_consent=true; path=/; max-age=31536000; SameSite=Lax';
    } catch {
      // Bỏ qua lỗi quota storage
    }
    setIsVisible(false);
  };

  const handleDismiss = () => {
    setIsVisible(false);
  };

  if (!isVisible || isExcludedRoute) {
    return null;
  }

  return (
    <div
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 z-40 animate-in fade-in slide-in-from-bottom-5 duration-300"
    >
      <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-950/95 backdrop-blur-xl p-3 sm:p-3.5 shadow-2xl shadow-black/60 max-w-sm sm:max-w-md">
        {/* Nút đóng nhỏ ở góc */}
        <button
          onClick={handleDismiss}
          title="Đóng tạm thời"
          className="absolute top-1.5 right-1.5 text-zinc-500 hover:text-zinc-300 p-1 rounded-md transition-colors cursor-pointer"
        >
          <X size={12} />
        </button>

        <div className="flex items-center gap-2.5 min-w-0 pr-4">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
            <Cookie className="h-4 w-4 text-amber-400 shrink-0" />
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-white text-xs leading-none">
              {t('cookieTitle')}
            </h4>
            <p className="text-[11px] text-zinc-400 mt-1 leading-tight line-clamp-2">
              {t('cookieDesc')}
            </p>
          </div>
        </div>

        <button
          onClick={handleAccept}
          className="flex items-center justify-center gap-1 shrink-0 rounded-xl bg-blue-600 hover:bg-blue-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/25 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <Check size={13} />
          <span>{t('cookieAccept')}</span>
        </button>
      </div>
    </div>
  );
}