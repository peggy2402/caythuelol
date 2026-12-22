'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldAlert,
  Smartphone,
  Copy,
  Check,
  Clock,
  XCircle,
  Loader2,
  Globe,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { socket } from '@/lib/socket';
import { clearLocalAuthSession } from '@/lib/device-id';

interface DeviceLoginOtpPayload {
  challengeToken: string;
  otp: string;
  deviceLabel: string;
  ip: string;
  requestedAt: string;
  expiresAt: string;
}

interface SessionRevokedPayload {
  reason?: string;
  newDeviceLabel?: string;
  message?: string;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function DeviceSessionGuard() {
  const [mounted, setMounted] = useState(false);
  const [otpRequest, setOtpRequest] = useState<DeviceLoginOtpPayload | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [copied, setCopied] = useState(false);
  const [denying, setDenying] = useState(false);
  const isLoggingOutRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Đếm ngược thời hạn mã OTP trên thiết bị cũ
  useEffect(() => {
    if (!otpRequest?.expiresAt) {
      setSecondsLeft(0);
      return;
    }

    const updateRemaining = () => {
      const diff = Math.ceil((new Date(otpRequest.expiresAt).getTime() - Date.now()) / 1000);
      if (diff <= 0) {
        setSecondsLeft(0);
        setOtpRequest(null);
      } else {
        setSecondsLeft(diff);
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [otpRequest]);

  // Hỗ trợ đóng bằng phím ESC khi không đang gửi lệnh từ chối
  useEffect(() => {
    if (!otpRequest || denying) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOtpRequest(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [otpRequest, denying]);

  // Lắng nghe sự kiện Socket.IO & ApiInterceptor cho Single-Device Login
  useEffect(() => {
    const handleForceLogout = (payload?: SessionRevokedPayload) => {
      if (isLoggingOutRef.current) return;
      // Nếu không còn token (user đã tự đăng xuất) thì bỏ qua
      try {
        if (!window.localStorage.getItem('token') && !document.cookie.includes('token=')) {
          return;
        }
      } catch {}

      isLoggingOutRef.current = true;
      setOtpRequest(null);
      clearLocalAuthSession();

      try {
        if (socket.connected) socket.disconnect();
      } catch {}

      const msg =
        payload?.message ||
        (payload?.newDeviceLabel
          ? `Tài khoản vừa được đăng nhập trên ${payload.newDeviceLabel}.`
          : 'Tài khoản của bạn đã được đăng nhập trên một thiết bị khác.');

      toast.warning(msg, { duration: 6000 });
      window.dispatchEvent(new CustomEvent('user-updated'));

      const currentPath = window.location.pathname;
      if (currentPath !== '/login') {
        const deviceParam = payload?.newDeviceLabel
          ? `&device=${encodeURIComponent(payload.newDeviceLabel)}`
          : '';
        window.location.href = `/login?reason=session_revoked${deviceParam}`;
      } else {
        isLoggingOutRef.current = false;
      }
    };

    const onDeviceLoginOtp = (payload: DeviceLoginOtpPayload) => {
      if (!payload?.otp || !payload?.challengeToken) return;
      setCopied(false);
      setDenying(false);
      setOtpRequest(payload);
    };

    const onDeviceOtpDismissed = (payload: { challengeToken?: string }) => {
      setOtpRequest((prev) => {
        if (!prev) return null;
        if (payload?.challengeToken && prev.challengeToken !== payload.challengeToken) {
          return prev;
        }
        return null;
      });
    };

    const onSocketRevoked = (payload: SessionRevokedPayload) => {
      handleForceLogout(payload);
    };

    const onWindowRevoked = (event: Event) => {
      const custom = event as CustomEvent<SessionRevokedPayload>;
      handleForceLogout(custom.detail);
    };

    const syncPendingOtp = async () => {
      try {
        const token = window.localStorage.getItem('token') || window.localStorage.getItem('jwt');
        if (!token && !document.cookie.includes('token=')) return;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch('/api/auth/login/pending-device-otp', {
          method: 'GET',
          headers,
          credentials: 'include',
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        if (data?.pending?.otp && data?.pending?.challengeToken) {
          onDeviceLoginOtp(data.pending);
        }
      } catch {}
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void syncPendingOtp();
      }
    };

    socket.on('device_login_otp', onDeviceLoginOtp);
    socket.on('device_login_otp_dismissed', onDeviceOtpDismissed);
    socket.on('session_revoked', onSocketRevoked);
    socket.on('connect', syncPendingOtp);
    window.addEventListener('session-revoked', onWindowRevoked);
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    void syncPendingOtp();

    return () => {
      socket.off('device_login_otp', onDeviceLoginOtp);
      socket.off('device_login_otp_dismissed', onDeviceOtpDismissed);
      socket.off('session_revoked', onSocketRevoked);
      socket.off('connect', syncPendingOtp);
      window.removeEventListener('session-revoked', onWindowRevoked);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, []);

  const handleCopyOtp = async () => {
    if (!otpRequest?.otp) return;
    try {
      await navigator.clipboard.writeText(otpRequest.otp);
      setCopied(true);
      toast.success('Đã sao chép mã OTP 6 số.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`Mã OTP của bạn là: ${otpRequest.otp}`);
    }
  };

  const handleDenyRequest = async () => {
    if (!otpRequest?.challengeToken || denying) return;
    setDenying(true);
    try {
      const token = window.localStorage.getItem('token') || window.localStorage.getItem('jwt');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/auth/login/deny-device', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ challengeToken: otpRequest.challengeToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Không thể từ chối yêu cầu đăng nhập.');
      }
      toast.success(data.message || 'Đã chặn yêu cầu đăng nhập từ thiết bị lạ.');
      setOtpRequest(null);
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi từ chối yêu cầu.');
    } finally {
      setDenying(false);
    }
  };

  if (!mounted || !otpRequest) return null;

  const digits = otpRequest.otp.padEnd(6, ' ').slice(0, 6).split('');
  const requestedTime = (() => {
    try {
      return new Date(otpRequest.requestedAt).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return '';
    }
  })();

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-otp-modal-title"
      onClick={() => {
        if (!denying) setOtpRequest(null);
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950/95 shadow-2xl shadow-black/80 overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top accent line */}
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-cyan-400 to-blue-600" />

        <div className="p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h2
                  id="device-otp-modal-title"
                  className="text-base sm:text-lg font-extrabold text-white leading-tight"
                >
                  Yêu cầu đăng nhập thiết bị mới
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Chỉ nhập mã này nếu chính bạn đang đăng nhập
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={denying}
              onClick={() => setOtpRequest(null)}
              aria-label="Đóng thông báo"
              className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer shrink-0 disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Requesting device info */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-zinc-400">
                <Smartphone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Thiết bị yêu cầu:</span>
              </span>
              <span className="font-bold text-white text-right truncate">
                {otpRequest.deviceLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-zinc-400">
                <Globe className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Địa chỉ IP:</span>
              </span>
              <span className="font-mono font-semibold text-zinc-200">{otpRequest.ip}</span>
            </div>
            {requestedTime && (
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                  <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Thời gian:</span>
                </span>
                <span className="text-zinc-200">{requestedTime}</span>
              </div>
            )}
          </div>

          {/* Big 6-digit OTP Display */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-300">Mã OTP xác thực thiết bị mới</span>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
                <Clock className="w-3 h-3" />
                {formatCountdown(secondsLeft)}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {digits.map((digit, idx) => (
                <div
                  key={idx}
                  className="h-12 sm:h-14 rounded-xl border border-cyan-500/40 bg-cyan-500/10 flex items-center justify-center text-xl sm:text-2xl font-black text-cyan-300 tracking-wider shadow-inner"
                >
                  {digit}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyOtp}
              className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200 transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Đã sao chép mã OTP</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Sao chép mã OTP</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] text-zinc-400 leading-relaxed text-center">
            Khi thiết bị mới nhập đúng mã này, phiên đăng nhập trên thiết bị hiện tại sẽ tự động
            đăng xuất để bảo vệ tài khoản của bạn.
          </p>

          {/* Dual Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={denying}
              onClick={handleDenyRequest}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
            >
              {denying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              <span>Không phải tôi</span>
            </button>

            <button
              type="button"
              disabled={denying}
              onClick={() => setOtpRequest(null)}
              className="inline-flex items-center justify-center py-2.5 px-3 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              Đã hiểu, đóng lại
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
