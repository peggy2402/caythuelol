'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/lib/i18n';
import { Cookie, Check, X, ShieldCheck } from 'lucide-react';

// Các trang xác thực & đặt đơn tuyệt đối KHÔNG hiển thị banner Cookie để tránh đè lên thanh đặt đơn / form mobile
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
  '/checkout',
  '/services/',
];

export default function CookieConsent() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const { t } = useLanguage();

  const isExcludedRoute = EXCLUDED_COOKIE_ROUTES.some((route) => pathname?.startsWith(route));

  useEffect(() => {
    if (typeof window === 'undefined' || isExcludedRoute) return;

    try {
      const consent = localStorage.getItem('cookie_consent');
      if (!consent) {
        const timer = setTimeout(() => {
          setIsVisible(true);
        }, 2200);
        return () => clearTimeout(timer);
      }
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage (chế độ ẩn danh / in-app browser)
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
    <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-2.5 right-2.5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:bottom-4 z-[60] sm:w-auto sm:max-w-xl animate-in fade-in slide-in-from-bottom-3 duration-300 transform-gpu">
      <div className="flex items-center justify-between gap-2.5 sm:gap-3.5 rounded-2xl border border-white/10 bg-zinc-950/92 backdrop-blur-xl px-3 py-2.5 sm:px-4 sm:py-2.5 shadow-[0_10px_35px_rgba(0,0,0,0.75)] ring-1 ring-cyan-500/15">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Cookie className="h-3.5 w-3.5 text-amber-400 shrink-0" />
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-300 leading-snug min-w-0">
            <span>Website dùng Cookie để tối ưu phiên đăng nhập. </span>
            <Link
              href="/privacy#chinh-sach-cookie"
              className="text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-2 whitespace-nowrap"
            >
              Chính sách
            </Link>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleAccept}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-white shadow-md shadow-blue-600/25 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Check className="w-3 h-3 shrink-0" />
            <span>{t('cookieAccept')}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Đóng thông báo Cookie"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
