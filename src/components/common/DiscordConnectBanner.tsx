'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Link2, Loader2, MessageSquare, Unlink } from 'lucide-react';
import { toast } from 'sonner';

interface DiscordStatus {
  configured: boolean;
  oauthConfigured?: boolean;
  connected: boolean;
  discordUserId: string | null;
  username: string | null;
  globalName: string | null;
  avatar: string | null;
  connectedAt: string | null;
}

interface DiscordConnectBannerProps {
  returnTo?: string;
  compact?: boolean;
  required?: boolean;
  onConnected?: (username: string, discordUserId: string) => void;
  onStatusChange?: (connected: boolean, username?: string, discordUserId?: string) => void;
}

export default function DiscordConnectBanner({
  returnTo,
  compact = false,
  required = false,
  onConnected,
  onStatusChange,
}: DiscordConnectBannerProps) {
  const [status, setStatus] = useState<DiscordStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/auth/discord/status', { credentials: 'include' });
        if (!res.ok) return;
        const data: DiscordStatus = await res.json();
        if (!active) return;
        setStatus(data);
        if (onStatusChange) {
          onStatusChange(
            Boolean(data.connected),
            data.username || undefined,
            data.discordUserId || undefined,
          );
        }
        if (data.connected && data.username && data.discordUserId && onConnected) {
          onConnected(data.username, data.discordUserId);
        }
      } catch {
        // Ignore if not logged in
      } finally {
        if (active) setLoading(false);
      }
    };
    load();

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.get('discord_connected') === '1') {
        toast.success('Đã liên kết tài khoản Discord & tự động thêm vào Server LEORANK!');
        url.searchParams.delete('discord_connected');
        window.history.replaceState({}, '', url.toString());
      } else if (url.searchParams.get('discord_error')) {
        toast.error('Chưa hoàn tất liên kết Discord. Vui lòng thử lại nhé.');
        url.searchParams.delete('discord_error');
        window.history.replaceState({}, '', url.toString());
      }
    }

    return () => {
      active = false;
    };
  }, []);

  const handleConnect = async () => {
    if (status && status.oauthConfigured === false) {
      toast.info('Tính năng liên kết Discord tạm thời đang được bảo trì. Vui lòng thử lại sau ít phút.');
      return;
    }

    setConnecting(true);
    try {
      const target =
        returnTo || (typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/profile');
      // Gọi qua fetch (tự động gửi kèm Bearer Token + Cookie) thay vì chuyển hướng thô để tránh lỗi 401 trên Safari/Mobile
      const res = await fetch(`/api/auth/discord/authorize-url?returnTo=${encodeURIComponent(target)}`, {
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        if (res.status === 401) {
          toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại LEORANK rồi kết nối Discord nhé!');
        } else {
          toast.error(data?.message || 'Không thể khởi tạo liên kết Discord lúc này.');
        }
        setConnecting(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      toast.error('Lỗi kết nối mạng. Vui lòng thử lại.');
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnecting(true);
    try {
      const res = await fetch('/api/auth/discord/disconnect', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error();
      setStatus((prev) =>
        prev
          ? { ...prev, connected: false, discordUserId: null, avatar: null, connectedAt: null }
          : prev,
      );
      if (onStatusChange) {
        onStatusChange(false);
      }
      toast.success('Đã ngắt kết nối Discord.');
    } catch {
      toast.error('Không thể ngắt kết nối Discord lúc này.');
    } finally {
      setDisconnecting(false);
    }
  };

  if (loading) {
    return (
      <div
        className={`rounded-2xl border border-indigo-500/20 bg-zinc-900/70 flex items-center gap-3 animate-pulse ${
          compact ? 'p-3' : 'p-4'
        }`}
      >
        <div className="w-9 h-9 rounded-xl bg-indigo-500/15 shrink-0" />
        <div className="flex-1 space-y-1.5">
          <div className="h-3.5 w-44 rounded bg-zinc-800" />
          <div className="h-2.5 w-64 rounded bg-zinc-800/70" />
        </div>
      </div>
    );
  }

  if (status?.connected) {
    return (
      <div
        className={`rounded-2xl border border-indigo-500/30 bg-indigo-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          compact ? 'p-3' : 'p-4'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {status.avatar ? (
            <img
              src={status.avatar}
              alt={status.username || 'Discord'}
              className="w-9 h-9 rounded-full border border-indigo-400/40 shrink-0 object-cover"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-extrabold text-white truncate">
                {status.globalName || status.username}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                Đã liên kết Discord
              </span>
            </div>
            <p className="text-[11px] text-indigo-200/80 truncate mt-0.5">
              @{status.username} • Tự động vào phòng Voice Private &amp; nhận DM nhắc lịch Coaching
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={disconnecting}
          onClick={handleDisconnect}
          className="px-3 py-1.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-white inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
        >
          {disconnecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unlink className="w-3.5 h-3.5" />}
          <span>Ngắt kết nối</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border border-indigo-500/35 bg-gradient-to-r from-indigo-950/60 via-zinc-900/90 to-zinc-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        compact ? 'p-3 sm:p-3.5' : 'p-3.5 sm:p-4'
      }`}
    >
      <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 shrink-0 mt-0.5">
          <MessageSquare className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span>Kết nối Discord 1 chạm</span>
            {required && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[10px] font-bold whitespace-nowrap shrink-0">
                Bắt buộc trước khi đặt đơn
              </span>
            )}
          </div>
          <p className="text-[11px] text-zinc-400 leading-relaxed mt-1">
            Chỉ cần liên kết 1 lần duy nhất — hệ thống tự đưa bạn vào Server LEORANK, mở phòng Voice riêng tư &amp; gửi DM nhắc lịch.
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={connecting}
        onClick={handleConnect}
        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-lg shadow-indigo-600/25 transition-colors cursor-pointer disabled:opacity-60 touch-manipulation"
      >
        {connecting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <Link2 className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{connecting ? 'Đang chuyển hướng...' : 'Kết nối Discord'}</span>
      </button>
    </div>
  );
}
