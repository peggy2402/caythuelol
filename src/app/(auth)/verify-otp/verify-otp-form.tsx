'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { 
  Loader2, 
  ArrowLeft, 
  MailCheck, 
  ShieldCheck, 
  Lock, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';
import { toast } from 'sonner';
import { useLanguage } from '@/lib/i18n';

interface VerifyOtpFormProps {
  email: string;
}

export default function VerifyOtpForm({ email }: VerifyOtpFormProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [currentEmail, setCurrentEmail] = useState(email || '');
  const [inputEmail, setInputEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(60); // 60 giây đếm ngược
  const [canResend, setCanResend] = useState(false);

  // Xóa cookie token cũ khi vào trang OTP & phục hồi email nếu URL không có
  useEffect(() => {
    document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'token=; path=/; domain=.leorankgg.vn; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'token=; path=/; domain=www.leorankgg.vn; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'token=; path=/; domain=.leorank.site; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'token=; path=/; domain=www.leorank.site; expires=Thu, 01 Jan 1970 00:00:00 GMT';

    if (!email) {
      const stored = sessionStorage.getItem('pending_verification_email') || localStorage.getItem('pending_verification_email');
      if (stored) {
        setCurrentEmail(stored.trim().toLowerCase());
      }
    }
  }, [email]);

  const activeEmail = currentEmail || inputEmail.trim().toLowerCase();

  const maskedEmail = useMemo(() => {
    if (!activeEmail || !activeEmail.includes('@')) return activeEmail;
    const [local, domain] = activeEmail.split('@');
    if (local.length <= 2) return `${local}***@${domain}`;
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
  }, [activeEmail]);

  // Logic khôi phục thời gian đếm ngược khi reload trang
  useEffect(() => {
    const STORAGE_KEY = 'otp_resend_available_at';
    const savedTime = localStorage.getItem(STORAGE_KEY);
    const now = Date.now();

    if (savedTime) {
      const remaining = Math.ceil((parseInt(savedTime) - now) / 1000);
      if (remaining > 0) {
        setCountdown(remaining);
        setCanResend(false);
      } else {
        setCountdown(0);
        setCanResend(true);
      }
    } else {
      const nextTime = now + 60 * 1000;
      localStorage.setItem(STORAGE_KEY, nextTime.toString());
      setCountdown(60);
      setCanResend(false);
    }
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const verifyCode = async (codeToVerify?: string) => {
    const code = (codeToVerify ?? otp).trim();

    if (!activeEmail) {
      toast.error('Vui lòng nhập địa chỉ email cần xác thực');
      return;
    }

    if (code.length !== 6) {
      toast.error(t('otpRequired') || 'Vui lòng nhập đủ 6 chữ số OTP');
      return;
    }

    if (isVerifying) return;

    setIsVerifying(true);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: activeEmail, otp: code }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorMsg = Array.isArray(data.message)
          ? data.message[0]
          : (data.message || t(data.error as any) || t('verifyFailed') || 'Mã xác thực không hợp lệ');
        toast.error(errorMsg);
        return;
      }

      toast.success(data.message || t('verifySuccess') || 'Xác thực tài khoản thành công!');

      // Lưu token và user vào session trình duyệt
      if (data.token) {
        localStorage.setItem('token', data.token);
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
        }
        document.cookie = `token=${data.token}; path=/; max-age=${60 * 60 * 24 * 7}; secure; samesite=lax`;
        window.dispatchEvent(new CustomEvent('user-updated'));
      }

      localStorage.removeItem('pending_verification_email');
      sessionStorage.removeItem('pending_verification_email');
      localStorage.removeItem('otp_resend_available_at');

      // Chuyển hướng thẳng vào trang Dịch vụ
      window.location.href = '/services';
    } catch (error) {
      toast.error(t('connectionError'));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!activeEmail) {
      toast.error('Vui lòng nhập địa chỉ email cần gửi lại mã');
      return;
    }

    if (!canResend || isResending) return;
    
    setIsResending(true);
    try {
      const res = await fetch('/api/auth/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: activeEmail }),
      });
      
      const data = await res.json();
      if (!res.ok) {
        const errorMsg = Array.isArray(data.message)
          ? data.message[0]
          : (data.message || t(data.error as any) || 'Không thể gửi lại mã OTP');
        throw new Error(errorMsg);
      }

      toast.success(data.message || t('resendSuccess') || 'Mã xác thực mới đã được gửi!');
      
      const nextTime = Date.now() + 60 * 1000;
      localStorage.setItem('otp_resend_available_at', nextTime.toString());
      
      setCountdown(60);
      setCanResend(false);
    } catch (error: any) {
      toast.error(t(error.message as any) || error.message || t('resendFailed'));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white text-zinc-900 font-sans selection:bg-blue-500/30">
      {/* Left Side - OTP Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 relative bg-white">
        {/* Back Link */}
        <Link 
          href="/login" 
          className="absolute top-6 left-6 z-20 flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors group"
        >
          <div className="p-2 rounded-full bg-zinc-100 group-hover:bg-zinc-200 transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </div>
          <span className="font-medium text-sm">{t('backToLogin')}</span>
        </Link>

        <div className="w-full max-w-md space-y-8 relative z-10 animate-in slide-in-from-left-8 fade-in duration-700">
          <div className="text-center lg:text-left space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-50 text-blue-600 mb-4 lg:mx-0">
               <MailCheck className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900">{t('verifyTitle')}</h1>
            <p className="text-zinc-500">
              {t('verifyDesc')} <br className="hidden lg:block" />
              {activeEmail ? (
                <span className="font-semibold text-zinc-900">{maskedEmail}</span>
              ) : (
                <span className="font-semibold text-amber-600">Vui lòng nhập email tài khoản của bạn</span>
              )}
            </p>
          </div>

          {!currentEmail && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-600">Email của bạn:</label>
              <input
                type="email"
                value={inputEmail}
                onChange={(e) => setInputEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-xl bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
          )}

          <div className="space-y-6">
            <div className="flex justify-center lg:justify-start">
              <InputOTP
                maxLength={6}
                value={otp}
                onChange={(value) => {
                  setOtp(value);
                  if (value.length === 6) {
                    verifyCode(value);
                  }
                }}
                disabled={isVerifying}
                autoFocus
              >
                <InputOTPGroup className="gap-2 sm:gap-3">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <InputOTPSlot 
                      key={index} 
                      index={index} 
                      className="w-10 h-12 sm:w-12 sm:h-14 text-lg font-bold border-zinc-200 bg-zinc-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-xl transition-all shadow-sm text-zinc-900"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>

            <Button 
              onClick={() => verifyCode(otp)} 
              className="w-full h-12 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 transition-all transform hover:-translate-y-0.5 active:scale-[0.98]" 
              disabled={isVerifying || otp.length < 6 || !activeEmail}
            >
              {isVerifying ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  {t('verifying') || 'Đang xác thực...'}
                </>
              ) : (
                t('verifyBtn') || 'Xác thực tài khoản'
              )}
            </Button>

            <div className="text-center lg:text-left text-sm">
              <p className="text-zinc-500 mb-2">{t('didntReceive')}</p>
              {canResend ? (
                <button 
                  type="button"
                  onClick={handleResend} 
                  disabled={isResending || !activeEmail}
                  className="text-blue-600 font-bold hover:text-blue-500 hover:underline transition-colors flex items-center gap-2 mx-auto lg:mx-0 disabled:opacity-50"
                >
                  {isResending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang gửi lại mã...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{t('resendCode')}</span>
                    </>
                  )}
                </button>
              ) : (
                <span className="text-zinc-400 font-medium flex items-center justify-center lg:justify-start gap-2">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {t('resendIn')} {countdown}s
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Branding */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-center p-12 bg-zinc-900 overflow-hidden text-white">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-zinc-900 to-purple-900 opacity-90"></div>
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay"></div>
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-500/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"></div>

        <div className="relative z-10 max-w-lg space-y-8 animate-in slide-in-from-right-8 fade-in duration-700">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('security2FA')}</span>
            </div>
            <h2 className="text-4xl font-extrabold leading-tight">
              {t('protectAccount') || 'Bảo mật tài khoản'} <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                {t('absoluteSafety') || 'An toàn tuyệt đối'}
              </span>
            </h2>
            <p className="text-lg text-zinc-400 leading-relaxed">
              {t('verifyHelpDesc') || 'Mã OTP giúp bảo vệ tài khoản và ví tiền của bạn an toàn tuyệt đối trên hệ thống LeoRank.'}
            </p>
          </div>

          <div className="space-y-4">
            {[
              { icon: Lock, title: t('e2eEncryption') || 'Mã hóa đầu cuối', desc: t('e2eDesc') || 'Bảo vệ dữ liệu nghiêm ngặt' },
              { icon: MailCheck, title: t('instantVerify') || 'Xác thực nhanh chóng', desc: t('instantVerifyDesc') || 'Mã OTP gửi trực tiếp tới email của bạn' },
              { icon: CheckCircle2, title: t('secureTrans') || 'Giao dịch an toàn', desc: t('secureTransDesc') || 'Ngăn chặn truy cập trái phép' }
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:bg-white/10 transition-colors">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 text-blue-400 mt-0.5">
                  <item.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white">{item.title}</h3>
                  <p className="text-sm text-zinc-400 mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div className="absolute bottom-8 left-12 right-12 text-xs text-zinc-500 flex justify-between">
            <span>© {new Date().getFullYear()} LEORANK Security</span>
            <span>{t('privacyTerms') || 'Điều khoản & Bảo mật'}</span>
        </div>
      </div>
    </div>
  );
}
