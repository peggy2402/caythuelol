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

    const consent = localStorage.getItem('cookie_consent');
    if (!consent) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 2200);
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
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:bottom-5 z-[60] sm:w-[400px] animate-in fade-in slide-in-from-bottom-4 duration-300 transform-gpu">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/95 backdrop-blur-2xl p-4 shadow-[0_16px_50px_rgba(0,0,0,0.75)] ring-1 ring-cyan-500/15">
        {/* Điểm nhấn ánh sáng tinh tế trên viền */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-cyan-500/15 blur-2xl" />

        {/* Hàng tiêu đề: Icon + Tiêu đề + Nút đóng gọn gàng không đè nút bấm */}
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-inner">
              <Cookie className="h-4 w-4 text-amber-400 shrink-0" />
            </div>
            <div className="min-w-0">
              <h4 className="font-extrabold text-white text-xs sm:text-sm tracking-tight leading-snug">
                {t('cookieTitle')}
              </h4>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400/90">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span>Bảo mật phiên đăng nhập</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Đóng thông báo Cookie"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nội dung mô tả thoáng, không bị cắt cụt */}
        <p className="relative text-[11.5px] sm:text-xs text-zinc-400 mt-2.5 leading-relaxed">
          {t('cookieDesc')}{' '}
          <Link
            href="/privacy#chinh-sach-cookie"
            className="text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-2 whitespace-nowrap"
          >
            Xem chính sách
          </Link>
        </p>

        {/* Hàng nút bấm cân đối trên cả Mobile & Desktop */}
        <div className="relative mt-3.5 pt-3 border-t border-white/5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleDismiss}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            Để sau
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 px-4 py-2 text-xs font-extrabold text-white shadow-lg shadow-blue-600/25 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{t('cookieAccept')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
