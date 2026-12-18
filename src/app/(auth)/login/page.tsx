'use client';
import BarLoader from '@/components/ui/BarLoader';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  User,
  Loader2,
  ShieldCheck,
  Trophy,
  Zap,
  AlertCircle
} from 'lucide-react';
import { useLanguage } from '../../../lib/i18n';
import { toast } from 'sonner';
import { getOrCreateDeviceId } from '@/lib/device-id';
import DeviceOtpStep, { type DeviceOtpChallengeState } from './components/DeviceOtpStep';

function LoginForm() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState({ identifier: '', password: '' });
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [sessionNotice, setSessionNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [deviceChallenge, setDeviceChallenge] = useState<DeviceOtpChallengeState | null>(null);
  const [verifyingDeviceOtp, setVerifyingDeviceOtp] = useState(false);
  const [resendingDeviceOtp, setResendingDeviceOtp] = useState(false);

  useEffect(() => {
    // Tự động khôi phục tên đăng nhập / email đã ghi nhớ
    const savedId = localStorage.getItem('saved_login_identifier');
    if (savedId) {
      setFormData((prev) => ({ ...prev, identifier: savedId }));
      setRememberMe(true);
    }

    const errorParam = searchParams.get('error');
    const reasonParam = searchParams.get('reason');
    const deviceParam = searchParams.get('device');
    if (reasonParam === 'session_revoked') {
      const msg = deviceParam
        ? `Phiên đăng nhập trước đã kết thúc vì tài khoản được đăng nhập trên ${decodeURIComponent(deviceParam)}.`
        : 'Phiên đăng nhập trước đã kết thúc vì tài khoản được đăng nhập trên một thiết bị khác.';
      setSessionNotice(msg);
    }
    if (errorParam === 'GoogleAuthFailed') {
      const msg = reasonParam
        ? `Lỗi đăng nhập Google: ${decodeURIComponent(reasonParam)}`
        : 'Đăng nhập Google thất bại. Vui lòng thử lại!';
      setError(msg);
      toast.error(msg);
    }
  }, [searchParams]);

  const handleGoogleLogin = () => {
    window.location.href = '/api/auth/google';
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const finalizeAuthenticatedLogin = (data: { token: string; user: any }) => {
    if (rememberMe) {
      localStorage.setItem('saved_login_identifier', formData.identifier.trim());
    } else {
      localStorage.removeItem('saved_login_identifier');
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      const cookieDuration = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
      const secureFlag = window.location.protocol === 'https:' ? '; secure' : '';
      document.cookie = `token=${data.token}; path=/; max-age=${cookieDuration}${secureFlag}; samesite=lax`;
      window.dispatchEvent(new CustomEvent('user-updated'));
    }

    toast.success(t('welcomeBack'));
    const redirectUrl = searchParams.get('redirect');
    if (redirectUrl && redirectUrl.startsWith('/')) {
      window.location.href = redirectUrl;
      return;
    }
    window.location.href = '/services';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSessionNotice('');
    setLoading(true);

    // Basic validation
    if (!formData.identifier || !formData.password) {
      setError(t('loginInvalidInput'));
      setLoading(false);
      return;
    }

    try {
      const deviceUuid = getOrCreateDeviceId();
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, rememberMe, deviceUuid }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Nếu API báo tài khoản bị khóa -> Chuyển sang trang báo lỗi
        if (data.isBanned) {
          toast.error(data.message);
          router.push('/banned');
          return;
        }
        throw new Error(data.message || data.error || t('loginToastError'));
      }

      // Xử lý cơ chế Login 1 thiết bị: yêu cầu nhập OTP từ thiết bị cũ (hoặc Email dự phòng)
      if (data.requireDeviceOtp) {
        setDeviceChallenge({
          challengeToken: data.challengeToken,
          deviceUuid: data.deviceUuid || deviceUuid,
          deliveryChannel: data.deliveryChannel === 'EMAIL' ? 'EMAIL' : 'DEVICE',
          oldDeviceLabel: data.oldDeviceLabel || 'Thiết bị trước đó',
          maskedEmail: data.maskedEmail || '',
          expiresAt: data.expiresAt,
          message: data.message || '',
        });
        toast.info(data.message || 'Vui lòng nhập mã OTP 6 số để xác thực thiết bị mới.');
        return;
      }

      // Xử lý trường hợp tài khoản chưa xác thực OTP (quên verify lúc đăng ký)
      if (data.requireVerification) {
        toast.info(data.message || 'Tài khoản chưa được kích hoạt. Vui lòng nhập mã OTP vừa gửi vào email.');
        const targetEmail = (data.email || formData.identifier).trim().toLowerCase();
        
        // Xóa mọi token cũ để không bị redirect sai
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        document.cookie = 'token=; path=/; domain=.leorankgg.vn; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        document.cookie = 'token=; path=/; domain=www.leorankgg.vn; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        document.cookie = 'token=; path=/; domain=.leorank.site; expires=Thu, 01 Jan 1970 00:00:00 GMT';

        localStorage.setItem('pending_verification_email', targetEmail);
        sessionStorage.setItem('pending_verification_email', targetEmail);
        localStorage.removeItem('otp_resend_available_at');
        router.replace('/verify-otp?email=' + encodeURIComponent(targetEmail));
        return;
      }

      finalizeAuthenticatedLogin(data);
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyDeviceOtp = async (otp: string) => {
    if (!deviceChallenge) return;
    setError('');
    setVerifyingDeviceOtp(true);
    try {
      const res = await fetch('/api/auth/login/verify-device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeToken: deviceChallenge.challengeToken,
          otp,
          rememberMe,
          deviceUuid: deviceChallenge.deviceUuid || getOrCreateDeviceId(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Xác thực OTP thất bại.');
      }
      finalizeAuthenticatedLogin(data);
    } catch (err: any) {
      setError(err?.message || 'Mã OTP không hợp lệ.');
      toast.error(err?.message || 'Mã OTP không hợp lệ.');
    } finally {
      setVerifyingDeviceOtp(false);
    }
  };

  const handleResendDeviceOtp = async (preferEmail: boolean) => {
    if (!deviceChallenge) return;
    setError('');
    setResendingDeviceOtp(true);
    try {
      const res = await fetch('/api/auth/login/device-otp/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeToken: deviceChallenge.challengeToken,
          deviceUuid: deviceChallenge.deviceUuid || getOrCreateDeviceId(),
          preferEmail,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Không thể gửi lại mã OTP.');
      }
      setDeviceChallenge((prev) =>
        prev
          ? {
              ...prev,
              deliveryChannel: data.deliveryChannel === 'EMAIL' ? 'EMAIL' : 'DEVICE',
              maskedEmail: data.maskedEmail || prev.maskedEmail,
              expiresAt: data.expiresAt || prev.expiresAt,
              message: data.message || prev.message,
            }
          : null,
      );
      toast.success(data.message || 'Đã gửi lại mã OTP 6 số mới.');
    } catch (err: any) {
      setError(err?.message || 'Không thể gửi lại mã OTP.');
      toast.error(err?.message || 'Không thể gửi lại mã OTP.');
    } finally {
      setResendingDeviceOtp(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white text-zinc-900 font-sans selection:bg-blue-500/30">
      {/* Left Side - Branding (Hidden on Mobile) */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-12 bg-zinc-900 overflow-hidden text-white">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-blue-600/20 via-purple-900/20 to-zinc-950 z-0"></div>
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-500/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"></div>

        {/* Content */}
        <div className="relative z-10 animate-in slide-in-from-left-8 fade-in duration-700">
          <Link href="/" className="flex items-center gap-3 mb-12">
            <div className="relative h-10 w-10">
              <Image src="/logo.png" alt="Logo" fill className="object-contain" />
            </div>
            <span className="text-2xl font-bold tracking-tighter">
              LEO<span className="text-blue-500">RANK</span>
            </span>
          </Link>

          <div className="space-y-6 max-w-lg">
            <h1 className="text-5xl font-extrabold leading-tight">
              {t('heroTitle1')} <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                {t('heroTitle2')}
              </span>
            </h1>
            <p className="text-lg text-zinc-400">
              {t('introService')}
            </p>
          </div>
        </div>

        <div className="relative z-10 grid gap-4 animate-in slide-in-from-left-8 fade-in duration-700 delay-150">
          {[
            { icon: ShieldCheck, text: t('shieldCheck') },
            { icon: Trophy, text: t('teamBooster') },
            { icon: Zap, text: t('zap') },
          ].map((item, idx) => (
            <div key={idx} className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
                <item.icon className="w-6 h-6" />
              </div>
              <span className="font-medium text-zinc-200">{item.text}</span>
            </div>
          ))}
        </div>

        <div className="relative z-10 text-sm text-zinc-500">
          © {new Date().getFullYear()} LEORANK. All rights reserved.
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 relative">
        {/* Mobile Background Glow */}
        <Link
          href="/"
          className="absolute top-6 left-6 z-20 flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium text-sm">{t('backToHome')}</span>
        </Link>

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full max-w-lg bg-blue-500/5 blur-3xl lg:hidden"></div>

        <div className="w-full max-w-md space-y-8 relative z-10 animate-in slide-in-from-right-8 fade-in duration-700">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="relative h-10 w-10">
                <Image src="/logo.png" alt="Logo" fill className="object-contain" />
              </div>
              <span className="text-2xl font-bold tracking-tighter">
                LEO<span className="text-blue-500">RANK</span>
              </span>
            </Link>
          </div>

          {deviceChallenge ? (
            <DeviceOtpStep
              challenge={deviceChallenge}
              error={error}
              verifying={verifyingDeviceOtp}
              resending={resendingDeviceOtp}
              onVerify={handleVerifyDeviceOtp}
              onResend={handleResendDeviceOtp}
              onBack={() => {
                setDeviceChallenge(null);
                setError('');
              }}
            />
          ) : (
            <>
              <div className="text-center lg:text-left">
                <h2 className="text-3xl font-bold text-zinc-900">{t('login')}</h2>
                <p className="mt-2 text-zinc-500">{t('welcomeBack')}</p>
              </div>

              {sessionNotice && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 animate-in fade-in slide-in-from-top-2">
                  <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <span className="text-sm font-medium leading-snug">{sessionNotice}</span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-3 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 animate-in fade-in slide-in-from-top-2">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">{error}</span>
                </div>
              )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              {/* Email Input */}
              <div className="space-y-2">
                <label htmlFor="identifier" className="text-sm font-medium text-zinc-700 ml-1">{t('loginIdentifierLabel')}</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type="text"
                    id="identifier"
                    name="identifier"
                    required
                    className="autofill-light block w-full pl-10 pr-3 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-base sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                    placeholder={t('loginIdentifierLabel')}
                    value={formData.identifier}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-sm font-medium text-zinc-700">{t('password')}</label>
                  <Link href="/forgot-password" className="text-sm font-medium text-blue-600 hover:text-blue-500 transition-colors">
                    {t('forgotPassword')}
                  </Link>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    required
                    className="autofill-light block w-full pl-10 pr-10 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-base sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 bg-zinc-100 text-blue-600 focus:ring-blue-500/50 focus:ring-offset-0 cursor-pointer"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-zinc-600 cursor-pointer select-none">
                {t('rememberMe')}
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="relative w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 shadow-lg shadow-blue-500/25 transition-all transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                  Đang xử lý...
                </>
              ) : (
                <>
                  {t('loginBtn')}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </>
              )}
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-zinc-500">{t('orContinue')}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-zinc-200 rounded-xl bg-white hover:bg-zinc-50 text-zinc-700 hover:text-zinc-900 transition-all font-medium"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Google
          </button>

              <p className="text-center text-sm text-zinc-500">
                {t('noAccount')}{' '}
                <Link href="/register" className="font-bold text-blue-600 hover:text-blue-500 transition-colors">
                  {t('registerNow')}
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={<BarLoader fullScreen />}
    >
      <LoginForm />
    </Suspense>
  );
}
