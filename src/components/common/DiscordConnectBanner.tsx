'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  MessageSquare,
  Smartphone,
  Unlink,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

interface DiscordStatus {
  configured: boolean;
  oauthConfigured?: boolean;
  botConfigured?: boolean;
  connected: boolean;
  discordUserId: string | null;
  username: string | null;
  globalName: string | null;
  avatar: string | null;
  connectedAt: string | null;
}

interface LinkCodePayload {
  code: string;
  command: string;
  expiresAt: string;
  serverInviteUrl: string | null;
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
  const [disconnecting, setDisconnecting] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [linkData, setLinkData] = useState<LinkCodePayload | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const fetchStatus = async (announceIfConnected = false) => {
    try {
      const res = await fetch('/api/auth/discord/status', { credentials: 'include' });
      if (!res.ok) return null;
      const data: DiscordStatus = await res.json();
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
      if (announceIfConnected && data.connected) {
        setLinkData(null);
        toast.success(`Đã liên kết thành công tài khoản Discord @${data.username}!`);
      }
      return data;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    let active = true;
    fetchStatus(false).finally(() => {
      if (active) setLoading(false);
    });

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.get('discord_connected') === '1') {
        toast.success('Đã liên kết tài khoản Discord & tự động thêm vào Server LEORANK!');
        url.searchParams.delete('discord_connected');
        window.history.replaceState({}, '', url.toString());
      } else if (url.searchParams.get('discord_error')) {
        toast.error('Chưa hoàn tất liên kết Discord. Bạn có thể thử kết nối qua App Discord bên dưới.');
        url.searchParams.delete('discord_error');
        window.history.replaceState({}, '', url.toString());
      }
    }

    return () => {
      active = false;
    };
  }, []);

  // Tự động kiểm tra mỗi 3 giây khi đang mở mã /link để tự nhận kết nối ngay khi user gõ lệnh trên App Discord
  useEffect(() => {
    if (!linkData || status?.connected) return;
    const timer = setInterval(() => {
      fetchStatus(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [linkData, status?.connected]);

  const handleGenerateAppCode = async () => {
    setGeneratingCode(true);
    try {
      const res = await fetch('/api/auth/discord/link-code', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Không thể tạo mã xác thực lúc này');
      }
      setLinkData(data);
      setCopiedCmd(false);
      // Tự copy sẵn lệnh vào clipboard cho người dùng dán nhanh 1 chạm trên Discord
      if (typeof navigator !== 'undefined' && navigator.clipboard && data.command) {
        navigator.clipboard.writeText(data.command).then(() => {
          setCopiedCmd(true);
          toast.success(`Đã tự copy lệnh "${data.command}"! Mở App Discord và dán gửi ngay.`);
        }).catch(() => {});
      }
    } catch (err: any) {
      toast.error(err.message || 'Không thể tạo mã kết nối Discord.');
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleCopyCommand = () => {
    if (!linkData?.command) return;
    navigator.clipboard?.writeText(linkData.command);
    setCopiedCmd(true);
    toast.success(`Đã sao chép lệnh ${linkData.command}`);
    setTimeout(() => setCopiedCmd(false), 2500);
  };

  const handleConnectBrowserOAuth = () => {
    if (status && status.oauthConfigured === false) {
      toast.info('Vui lòng dùng nút "Kết nối qua App Discord" để liên kết nhanh không cần mật khẩu.');
      return;
    }
    const target =
      returnTo || (typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/profile');
    window.location.href = `/api/auth/discord/connect?returnTo=${encodeURIComponent(target)}`;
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
      className={`rounded-2xl border border-indigo-500/35 bg-gradient-to-r from-indigo-950/60 via-zinc-900/90 to-zinc-900/90 space-y-3 ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 shrink-0 mt-0.5">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2 flex-wrap">
              <span>Kết nối Discord (Tự động hóa Coaching 1-1)</span>
              {required && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[10px] font-bold">
                  Bắt buộc trước khi đặt đơn
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">
              Dùng ngay <strong className="text-zinc-200">App Discord đã đăng nhập sẵn</strong> trên điện thoại / máy tính (không cần gõ mật khẩu trên trình duyệt).
            </p>
          </div>
        </div>

        {!linkData && (
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={generatingCode}
              onClick={handleGenerateAppCode}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-lg shadow-indigo-600/25 transition-colors cursor-pointer disabled:opacity-50"
            >
              {generatingCode ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Kết nối qua App Discord</span>
            </button>

            <button
              type="button"
              onClick={handleConnectBrowserOAuth}
              className="flex-1 sm:flex-none px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              title="Dành cho máy tính đã đăng nhập sẵn Discord trên trình duyệt"
            >
              <Globe className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
              <span>Qua trình duyệt</span>
            </button>
          </div>
        )}
      </div>

      {/* Khung hướng dẫn 2 bước cực nhanh bằng lệnh /link trong App Discord */}
      {linkData && (
        <div className="p-3.5 rounded-xl bg-zinc-950/90 border border-indigo-500/35 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span>Liên kết nhanh bằng App Discord (Không cần mật khẩu)</span>
            </div>
            <button
              type="button"
              onClick={() => setLinkData(null)}
              className="text-zinc-500 hover:text-white p-1 rounded-lg cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <ol className="text-[11.5px] text-zinc-300 space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>
              Bấm nút <strong className="text-white">Mở App Discord LEORANK</strong> bên dưới để mở thẳng App Discord đã đăng nhập sẵn của bạn.
            </li>
            <li>
              Ở bất kỳ kênh chat nào trong Server LEORANK, dán và gửi lệnh sau:
            </li>
          </ol>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-900 border border-indigo-500/40 font-mono text-sm font-black text-cyan-300">
              <span>{linkData.command}</span>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 text-[11px] font-sans font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedCmd ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCmd ? 'Đã copy' : 'Copy lệnh'}</span>
              </button>
            </div>

            {linkData.serverInviteUrl && (
              <a
                href={linkData.serverInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-md shadow-indigo-600/25 shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Mở App Discord LEORANK</span>
              </a>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400 pt-1">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              Đang chờ bạn gửi lệnh trên Discord — trang sẽ tự cập nhật ngay lập tức...
            </span>
            <button
              type="button"
              onClick={handleConnectBrowserOAuth}
              className="text-indigo-400 hover:underline font-semibold whitespace-nowrap cursor-pointer"
            >
              Dùng OAuth trình duyệt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
