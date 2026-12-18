'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  Smartphone,
  Mail,
  Loader2,
  ArrowLeft,
  RefreshCw,
  Clock,
  AlertCircle,
} from 'lucide-react';

export interface DeviceOtpChallengeState {
  challengeToken: string;
  deviceUuid: string;
  deliveryChannel: 'DEVICE' | 'EMAIL';
  oldDeviceLabel: string;
  maskedEmail: string;
  expiresAt: string;
  message: string;
}

interface Props {
  challenge: DeviceOtpChallengeState;
  error: string;
  verifying: boolean;
  resending: boolean;
  onVerify: (otp: string) => Promise<void>;
  onResend: (preferEmail: boolean) => Promise<void>;
  onBack: () => void;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function DeviceOtpStep({
  challenge,
  error,
  verifying,
  resending,
  onVerify,
  onResend,
  onBack,
}: Props) {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [resendCooldown, setResendCooldown] = useState(30);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, [challenge.challengeToken]);

  useEffect(() => {
    const updateExpiry = () => {
      const diff = Math.ceil((new Date(challenge.expiresAt).getTime() - Date.now()) / 1000);
      setSecondsLeft(Math.max(0, diff));
    };
    updateExpiry();
    const timer = window.setInterval(updateExpiry, 1000);
    return () => window.clearInterval(timer);
  }, [challenge.expiresAt]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleDigitChange = (index: number, raw: string) => {
    const onlyDigits = raw.replace(/\D/g, '');
    if (!onlyDigits) {
      setDigits((prev) => prev.map((d, i) => (i === index ? '' : d)));
      return;
    }

    if (onlyDigits.length > 1) {
      // Hỗ trợ dán nguyên chuỗi 6 số (Paste / iOS AutoFill OTP)
      const next = [...digits];
      for (let i = 0; i < 6 && index + i < 6; i += 1) {
        if (onlyDigits[i]) next[index + i] = onlyDigits[i];
      }
      setDigits(next);
      const focusIdx = Math.min(5, index + onlyDigits.length);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => prev.map((d, i) => (i === index ? onlyDigits : d)));
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setDigits(next);
    inputsRef.current[Math.min(5, pasted.length)]?.focus();
  };

  const otpValue = digits.join('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpValue.length !== 6 || verifying) return;
    await onVerify(otpValue);
  };

  const triggerResend = async (preferEmail: boolean) => {
    if (resending) return;
    await onResend(preferEmail);
    setDigits(['', '', '', '', '', '']);
    setResendCooldown(preferEmail ? 60 : 30);
    inputsRef.current[0]?.focus();
  };

  const isDeviceChannel = challenge.deliveryChannel === 'DEVICE';

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="space-y-2 text-center lg:text-left">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 mb-2">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900">Xác thực thiết bị mới</h2>
        <p className="text-sm text-zinc-500">
          Mỗi tài khoản chỉ được phép đăng nhập trên 1 thiết bị tại một thời điểm.
        </p>
      </div>

      {/* Delivery Info Card */}
      <div
        className={`rounded-2xl border p-4 flex items-start gap-3 text-sm ${
          isDeviceChannel
            ? 'bg-blue-50/70 border-blue-200 text-blue-950'
            : 'bg-amber-50/70 border-amber-200 text-amber-950'
        }`}
      >
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
            isDeviceChannel ? 'bg-blue-600 text-white' : 'bg-amber-500 text-white'
          }`}
        >
          {isDeviceChannel ? (
            <Smartphone className="w-4 h-4" />
          ) : (
            <Mail className="w-4 h-4" />
          )}
        </div>
        <div className="space-y-1 min-w-0">
          <div className="font-bold text-xs sm:text-sm">
            {isDeviceChannel
              ? `Mã OTP đã hiện trên: ${challenge.oldDeviceLabel}`
              : `Đã gửi mã OTP tới email: ${challenge.maskedEmail}`}
          </div>
          <p className="text-xs opacity-85 leading-relaxed">
            {isDeviceChannel
              ? 'Hãy mở thiết bị cũ đang đăng nhập để xem mã OTP 6 số hiển thị trên màn hình và nhập vào bên dưới.'
              : 'Thiết bị cũ đang ngoại tuyến. Hãy kiểm tra hộp thư đến (hoặc mục Spam) để lấy mã OTP 6 số.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span className="font-medium leading-snug">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <label className="font-semibold text-zinc-700">Nhập mã OTP 6 chữ số</label>
            <span
              className={`inline-flex items-center gap-1 font-mono font-bold px-2 py-0.5 rounded-full ${
                secondsLeft > 30
                  ? 'bg-zinc-100 text-zinc-700'
                  : 'bg-red-50 text-red-600 border border-red-200'
              }`}
            >
              <Clock className="w-3 h-3" />
              {secondsLeft > 0 ? formatTimer(secondsLeft) : 'Hết hạn'}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputsRef.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                maxLength={6}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={handlePaste}
                aria-label={`Chữ số OTP thứ ${idx + 1}`}
                className="autofill-light h-12 sm:h-14 w-full text-center text-xl font-black rounded-xl border border-zinc-300 bg-zinc-50 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-600 focus:bg-white transition-all"
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={otpValue.length !== 6 || verifying || secondsLeft <= 0}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 shadow-lg shadow-blue-500/25 transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
        >
          {verifying ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Đang xác thực...</span>
            </>
          ) : (
            <span>Xác nhận &amp; Đăng nhập</span>
          )}
        </button>
      </form>

      {/* Resend & Email Fallback Actions */}
      <div className="space-y-2.5 pt-1 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-600">
          <span>Chưa nhận được mã?</span>
          <button
            type="button"
            disabled={resendCooldown > 0 || resending}
            onClick={() => triggerResend(!isDeviceChannel)}
            className="inline-flex items-center gap-1 font-bold text-blue-600 hover:text-blue-500 disabled:text-zinc-400 cursor-pointer disabled:cursor-not-allowed"
          >
            {resending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>
              {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : 'Gửi lại mã OTP'}
            </span>
          </button>
        </div>

        {isDeviceChannel && (
          <button
            type="button"
            disabled={resending}
            onClick={() => triggerResend(true)}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Thiết bị cũ không có mạng? Gửi OTP qua Email</span>
          </button>
        )}

        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 mt-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại trang đăng nhập</span>
          </button>
        </div>
      </div>
    </div>
  );
}
