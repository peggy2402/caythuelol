'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

function DesktopAuthSuccessContent() {
  const searchParams = useSearchParams();
  const code = (searchParams.get('code') || '').trim();
  const state = (searchParams.get('state') || '').trim();
  const error = (searchParams.get('error') || '').trim();

  const [attemptedLaunch, setAttemptedLaunch] = useState(false);

  const deepLinkUrl = useMemo(() => {
    if (!code || !state) return null;
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(code) || !/^[A-Za-z0-9_-]{24,128}$/.test(state)) {
      return null;
    }
    return `leorank://auth-callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
  }, [code, state]);

  useEffect(() => {
    if (!deepLinkUrl || error) return;

    const timer = window.setTimeout(() => {
      setAttemptedLaunch(true);
      window.location.href = deepLinkUrl;
    }, 350);

    return () => window.clearTimeout(timer);
  }, [deepLinkUrl, error]);

  const isSuccess = Boolean(deepLinkUrl) && !error;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-gradient-to-b from-zinc-900/95 to-zinc-950 p-7 sm:p-8 shadow-2xl space-y-6 text-center">
        {isSuccess ? (
          <>
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400 mx-auto shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Đăng nhập Google thành công
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Phiên xác thực đã được đồng bộ an toàn với{' '}
                <strong className="text-zinc-200">LeoRank Desktop</strong>. Ứng dụng sẽ tự động đăng nhập sau vài giây — bạn có thể quay lại ứng dụng hoặc đóng tab này.
              </p>
            </div>

            {deepLinkUrl && (
              <div className="space-y-3 pt-1">
                <a
                  href={deepLinkUrl}
                  className="w-full h-11 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition-all"
                >
                  <span>Mở lại LeoRank Desktop</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>

                <p className="text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>
                    {attemptedLaunch
                      ? 'Nếu trình duyệt không tự mở app, LeoRank Desktop vẫn sẽ tự nhận phiên trong 2 giây.'
                      : 'Đang mở lại LeoRank Desktop...'}
                  </span>
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-400 mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl font-extrabold text-white">
                Không thể hoàn tất đăng nhập Google
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Phiên xác thực đã hết hạn hoặc bị hủy. Vui lòng quay lại{' '}
                <strong className="text-zinc-200">LeoRank Desktop</strong> và bấm thử lại nút đăng nhập Google.
              </p>
            </div>

            <Link
              href="/download"
              className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
            >
              Về trang LeoRank Desktop
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function DesktopAuthSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center gap-2 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
          <span>Đang xác nhận phiên đăng nhập...</span>
        </div>
      }
    >
      <DesktopAuthSuccessContent />
    </Suspense>
  );
}
