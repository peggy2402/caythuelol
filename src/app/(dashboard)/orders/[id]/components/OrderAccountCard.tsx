'use client';

import React, { useState } from 'react';
import { format } from 'date-fns';
import { Shield, Pencil, Eye, EyeOff, Lock, Globe, Sparkles, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { ProviderLogo } from '@/app/services/[game]/[service]/components/ProviderLogo';
import ServerFlag from '@/components/ServerFlag';
import { getServerByCode } from '@/lib/servers';

const PLATFORM_LABEL_MAP: Record<string, string> = {
  riot: 'Riot Games',
  'riot games': 'Riot Games',
  ingame_only: 'Chơi cùng (Không cần mật khẩu)',
  facebook: 'Facebook',
  google: 'Google',
  apple: 'Apple ID',
  'apple id': 'Apple ID',
  xbox: 'Xbox',
  playstation: 'PlayStation',
  psn: 'PlayStation',
  garena: 'Garena',
  steam: 'Steam',
  vng: 'VNG Games',
  epic: 'Epic Games',
  ea: 'EA Account',
  hoyoverse: 'HoYoverse',
};

interface OrderAccountCardProps {
  order: any;
  isCustomer: boolean;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  onOpenEditAccount: () => void;
  isHighlighted?: boolean;
  accountUpdatedAt?: string | Date | null;
}

export default function OrderAccountCard({
  order,
  isCustomer,
  showPassword,
  setShowPassword,
  onOpenEditAccount,
  isHighlighted = false,
  accountUpdatedAt,
}: OrderAccountCardProps) {
  const username =
    order.details?.account_info?.username ||
    order.details?.account_username ||
    order.account_credentials?.username ||
    'Chưa cập nhật';
  const rawPassword =
    order.details?.account_info?.password ||
    order.details?.account_password ||
    order.account_credentials?.password ||
    '';
  const platform =
    order.details?.account_info?.platform ||
    order.details?.account_type ||
    order.account_credentials?.platform ||
    'RIOT';
  const isIngameOnly = platform.trim().toLowerCase() === 'ingame_only';
  const platformLabel =
    PLATFORM_LABEL_MAP[platform.trim().toLowerCase()] || platform.toUpperCase();

  const [copiedUsername, setCopiedUsername] = useState(false);

  const handleCopyUsername = async () => {
    if (!username || username === 'Chưa cập nhật') return;
    try {
      await navigator.clipboard.writeText(username);
      setCopiedUsername(true);
      toast.success('Đã sao chép tên tài khoản / Ingame');
      setTimeout(() => setCopiedUsername(false), 1800);
    } catch {
      toast.error('Không thể sao chép, vui lòng thử lại');
    }
  };

  const orderGame = order.details?.game || order.snapshot?.gameCode || order.service_id?.game;
  const rawServer = order.details?.server || '';
  const serverObj = getServerByCode(rawServer, orderGame);
  const isCoachingOrder = order.serviceType === 'COACHING' || Boolean(order.details?.is_coaching);

  if (isCoachingOrder) {
    const discordVal = order.details?.discord_id || username || 'Chưa cập nhật';
    const riotOrIngame = order.details?.riot_id || order.details?.ingame_name || 'Chưa cung cấp';
    return (
      <div id="order-account-card" className="scroll-mt-28">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-zinc-400 uppercase flex items-center gap-2">
            <Shield className="w-4 h-4 text-sky-400" />
            <span>Thông tin kết nối Coaching</span>
          </h3>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
            Không yêu cầu mật khẩu game
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-zinc-950 p-3.5 sm:p-4 rounded-xl border border-zinc-800">
          <div className="min-w-0">
            <span className="text-xs text-zinc-500 block mb-1">Discord ID (Voice &amp; Share Screen)</span>
            <span className="font-mono text-indigo-300 font-bold text-sm select-all break-all">{discordVal}</span>
          </div>
          <div className="min-w-0">
            <span className="text-xs text-zinc-500 block mb-1">Riot ID / Tên Ingame học viên</span>
            <span className="font-mono text-cyan-300 font-bold text-sm select-all break-all">{riotOrIngame}</span>
          </div>
          <div>
            <span className="text-xs text-zinc-500 block mb-1">Máy chủ (Server)</span>
            {serverObj ? (
              <div className="inline-flex items-center gap-2">
                <ServerFlag code={serverObj.code} size="sm" />
                <span className="font-semibold text-white text-sm">
                  {serverObj.name} ({serverObj.code})
                </span>
              </div>
            ) : (
              <span className="font-semibold text-white text-sm">{rawServer || 'VN'}</span>
            )}
          </div>
          {order.details?.vod_link && (
            <div>
              <span className="text-xs text-zinc-500 block mb-1">Link VOD / Replay</span>
              <a
                href={order.details.vod_link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-sky-400 hover:underline break-all"
              >
                {order.details.vod_link}
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  const hasFreshUpdate = Boolean(accountUpdatedAt);
  const showGoldenGlow = Boolean(isHighlighted || hasFreshUpdate);
  const updatedTimeLabel = (() => {
    if (!accountUpdatedAt) return null;
    const d = new Date(accountUpdatedAt);
    return Number.isNaN(d.getTime()) ? null : format(d, 'HH:mm dd/MM');
  })();

  return (
    <div id="order-account-card" className="scroll-mt-28">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className={`text-sm font-bold uppercase flex items-center gap-2 ${showGoldenGlow ? 'text-amber-300' : 'text-zinc-400'}`}>
            <Shield className={`w-4 h-4 ${showGoldenGlow ? 'text-amber-400' : 'text-emerald-400'}`} />
            <span>Tài khoản Game</span>
          </h3>
          {showGoldenGlow && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-bold shadow-[0_0_12px_rgba(245,158,11,0.3)] whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
              <span>{updatedTimeLabel ? `Mới cập nhật lúc ${updatedTimeLabel}` : 'Tài khoản vừa thay đổi'}</span>
            </span>
          )}
        </div>
        {isCustomer && ['PENDING_PAYMENT', 'PAID'].includes(order.status) && (
          <button
            onClick={onOpenEditAccount}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" /> Chỉnh sửa
          </button>
        )}
      </div>

      <div
        className={`grid grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border transition-all duration-500 ${
          isHighlighted
            ? 'bg-amber-950/30 border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_38px_rgba(245,158,11,0.4)]'
            : hasFreshUpdate
              ? 'bg-amber-950/15 border-amber-500/60 ring-1 ring-amber-400/35 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
              : 'bg-zinc-950 border-zinc-800'
        }`}
      >
        <div className="min-w-0">
          <span className="text-xs text-zinc-500 block mb-1">Nền tảng / Loại tài khoản</span>
          <div className="inline-flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-md bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0 p-0.5">
              <ProviderLogo provider={platform} className="w-4 h-4 object-contain" />
            </div>
            <span className="font-semibold text-white text-sm truncate">{platformLabel}</span>
          </div>
        </div>
        <div className={`col-span-2 sm:col-span-1 min-w-0 ${showGoldenGlow ? 'bg-amber-500/10 border border-amber-400/30 rounded-lg px-2.5 py-1.5 -mx-1' : ''}`}>
          <span className={`text-xs block mb-1 ${showGoldenGlow ? 'text-amber-300 font-semibold' : 'text-zinc-500'}`}>
            Tên tài khoản / Đăng nhập
          </span>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`font-mono font-bold text-sm break-all ${showGoldenGlow ? 'text-amber-200' : 'text-cyan-300'}`}>
              {username}
            </span>
            {username && username !== 'Chưa cập nhật' && (
              <button
                type="button"
                onClick={handleCopyUsername}
                className="text-zinc-400 hover:text-cyan-300 p-1 rounded hover:bg-zinc-800/80 transition-colors cursor-pointer shrink-0"
                title="Sao chép tên tài khoản / Ingame"
              >
                {copiedUsername ? (
                  <Check size={14} className="text-emerald-400" />
                ) : (
                  <Copy size={14} />
                )}
              </button>
            )}
          </div>
        </div>
        <div className={`col-span-2 sm:col-span-1 min-w-0 ${showGoldenGlow ? 'bg-amber-500/10 border border-amber-400/30 rounded-lg px-2.5 py-1.5 -mx-1' : ''}`}>
          <span className={`text-xs block mb-1 ${showGoldenGlow ? 'text-amber-300 font-semibold' : 'text-zinc-500'}`}>
            Mật khẩu
          </span>
          {isIngameOnly && !rawPassword ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-md">
              Không cần mật khẩu
            </span>
          ) : (
            <div className="font-mono text-white flex items-center gap-2 min-w-0">
              <span className={`min-w-0 break-all ${showGoldenGlow ? 'text-amber-100 font-bold' : ''}`}>
                {showPassword ? rawPassword || '••••••••' : '••••••••'}
              </span>
              {rawPassword ? (
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-zinc-400 hover:text-white p-1 rounded hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              ) : (
                <Lock className="w-3 h-3 text-zinc-600 shrink-0" />
              )}
            </div>
          )}
        </div>
        <div>
          <span className="text-xs text-zinc-500 block mb-1">Máy chủ (Server)</span>
          {serverObj ? (
            <div className="inline-flex items-center gap-2">
              <ServerFlag code={serverObj.code} size="sm" />
              <span className="text-white font-semibold text-sm">{serverObj.name}</span>
              <span className="text-[11px] font-mono font-bold text-zinc-300 bg-zinc-900 border border-white/10 px-1.5 py-0.5 rounded">
                {serverObj.code}
              </span>
            </div>
          ) : rawServer ? (
            <div className="inline-flex items-center gap-2">
              <Globe className="w-4 h-4 text-zinc-400 shrink-0" />
              <span className="text-white font-semibold text-sm">{rawServer}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-zinc-400 text-sm font-medium">
              <Globe className="w-4 h-4 text-zinc-500 shrink-0" />
              <span>Mặc định</span>
            </div>
          )}
        </div>
        <div>
          <span className="text-xs text-zinc-500 block">Chế độ</span>
          <span className="text-white font-medium text-sm">
            {(() => {
              const normalizedGame = String(orderGame || 'LOL').toUpperCase();
              const rawQueue = String(
                order.details?.queue_type || order.details?.queueType || ''
              ).toUpperCase();

              if (
                ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].some((c) =>
                  normalizedGame.includes(c)
                )
              ) {
                if (rawQueue === 'NORMAL' || rawQueue === 'CLASSIC') return 'Đấu Thường';
                return 'Đấu Xếp Hạng (Cày Rank)';
              }
              if (normalizedGame.includes('VAL')) {
                return 'Competitive (Đấu Hạng)';
              }
              if (normalizedGame.includes('TFT')) {
                return 'Đấu Xếp Hạng (TFT)';
              }
              if (['SOLO', 'SOLO_DUO'].includes(rawQueue)) return 'Đơn / Đôi';
              if (rawQueue === 'FLEX') return 'Linh Hoạt';
              return order.details?.queue_type || order.details?.queueType || 'Mặc định';
            })()}
          </span>
        </div>
        {order.details?.note && (
          <div className="md:col-span-2 pt-2 border-t border-zinc-900">
            <span className="text-xs text-zinc-500 block">Ghi chú</span>
            <p className="text-xs text-zinc-300 bg-zinc-900/60 p-2.5 rounded-lg border border-white/5 mt-1">
              {order.details.note}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
