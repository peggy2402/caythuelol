'use client';

import React from 'react';
import { Shield, Pencil, Eye, EyeOff, Lock, Globe } from 'lucide-react';
import { ProviderLogo } from '@/app/services/[game]/[service]/components/ProviderLogo';
import ServerFlag from '@/components/ServerFlag';
import { getServerByCode } from '@/lib/servers';

const PLATFORM_LABEL_MAP: Record<string, string> = {
  riot: 'Riot Games',
  'riot games': 'Riot Games',
  facebook: 'Facebook',
  google: 'Google',
  apple: 'Apple ID',
  'apple id': 'Apple ID',
  xbox: 'Xbox',
  playstation: 'PlayStation',
  psn: 'PlayStation',
  garena: 'Garena',
  steam: 'Steam',
};

interface OrderAccountCardProps {
  order: any;
  isCustomer: boolean;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  onOpenEditAccount: () => void;
}

export default function OrderAccountCard({
  order,
  isCustomer,
  showPassword,
  setShowPassword,
  onOpenEditAccount,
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
  const platformLabel =
    PLATFORM_LABEL_MAP[platform.trim().toLowerCase()] || platform.toUpperCase();

  const orderGame = order.details?.game || order.snapshot?.gameCode || order.service_id?.game;
  const rawServer = order.details?.server || '';
  const serverObj = getServerByCode(rawServer, orderGame);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-zinc-400 uppercase flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-400" /> Tài khoản Game
        </h3>
        {isCustomer && ['PENDING_PAYMENT', 'PAID'].includes(order.status) && (
          <button
            onClick={onOpenEditAccount}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" /> Chỉnh sửa
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
        <div>
          <span className="text-xs text-zinc-500 block mb-1">Nền tảng / Loại tài khoản</span>
          <div className="inline-flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0 p-0.5">
              <ProviderLogo provider={platform} className="w-4 h-4 object-contain" />
            </div>
            <span className="font-semibold text-white text-sm">{platformLabel}</span>
          </div>
        </div>
        <div>
          <span className="text-xs text-zinc-500 block mb-1">Tên tài khoản / Đăng nhập</span>
          <span className="font-mono text-cyan-300 font-bold text-sm">{username}</span>
        </div>
        <div>
          <span className="text-xs text-zinc-500 block mb-1">Mật khẩu</span>
          <div className="font-mono text-white flex items-center gap-2">
            <span>{showPassword ? rawPassword || '••••••••' : '••••••••'}</span>
            {rawPassword ? (
              <button
                onClick={() => setShowPassword(!showPassword)}
                className="text-zinc-400 hover:text-white p-1 rounded hover:bg-zinc-800 transition-colors cursor-pointer"
                title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            ) : (
              <Lock className="w-3 h-3 text-zinc-600" />
            )}
          </div>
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
