'use client';

import Link from 'next/link';
import {
  ShieldCheck,
  Zap,
  CreditCard,
  Wallet,
  Shield,
  AlertTriangle,
  Landmark,
  Users,
  Briefcase,
  Sliders,
  Bell,
} from 'lucide-react';
import UserBadge from '@/components/UserBadge';
import { DashboardPulseDot } from './DashboardMotion';

interface DashboardHeaderProps {
  user: any;
  activeOrdersCount: number;
  unreadNotificationsCount?: number;
  vip: {
    name: string;
    discount: string;
    color: string;
    bg: string;
  };
  language?: string;
  setLanguage?: (lang: any) => void;
  onOpenDeposit: () => void;
  /** Khi Admin bấm "Trung Tâm Quản Trị Admin" trên giao diện mobile của `/admin/dashboard` */
  onOpenAdminPanel?: () => void;
}

export default function DashboardHeader({
  user,
  activeOrdersCount,
  unreadNotificationsCount = 0,
  vip,
  onOpenDeposit,
  onOpenAdminPanel,
}: DashboardHeaderProps) {
  const role = String(user?.role || 'CUSTOMER').toUpperCase();
  const isAdmin = role === 'ADMIN' || role === 'STAFF';
  const isBooster = role === 'BOOSTER';

  const roleBadgeLabel = isAdmin
    ? role === 'STAFF'
      ? 'Nhân viên'
      : 'Quản trị'
    : isBooster
      ? 'Booster Pro'
      : vip.name;

  const roleBadgeClasses = isAdmin
    ? 'bg-purple-500/15 border-purple-500/35 text-purple-300'
    : isBooster
      ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
      : `${vip.bg} ${vip.color}`;

  return (
    <div className="relative overflow-hidden rounded-[22px] sm:rounded-3xl bg-gradient-to-br from-[#081021] via-[#0B162C] to-[#0F1B35] border border-cyan-500/25 p-4 sm:p-7 shadow-[0_15px_40px_rgba(0,0,0,0.6)]">
      {/* Ambient Top Glow */}
      <div className="absolute top-0 right-0 -mt-16 -mr-16 h-64 w-64 sm:h-80 sm:w-80 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 h-36 w-36 sm:h-40 sm:w-40 rounded-full bg-blue-600/15 blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6">
        {/* User Profile Info + Mobile Bell Button (1:1 Mobile App) */}
        <div className="flex items-start sm:items-center justify-between gap-3 min-w-0">
          <div className="flex items-start sm:items-center gap-3 sm:gap-5 min-w-0 flex-1">
            <div className="relative shrink-0">
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-[14px] sm:rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 p-[2px] shadow-[0_0_24px_rgba(6,182,212,0.4)]">
                <div className="w-full h-full bg-zinc-950 rounded-[12px] sm:rounded-[14px] flex items-center justify-center overflow-hidden">
                  {user?.avatar || user?.profile?.avatar ? (
                    <img
                      src={user?.avatar || user?.profile?.avatar}
                      alt={user.username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl sm:text-2xl font-black text-cyan-400 font-mono">
                      {user?.username?.charAt(0)?.toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
              </div>
              <span className="absolute -bottom-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center bg-[#0A0E17] rounded-full border-[1.5px] border-cyan-400/55">
                <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-400" />
              </span>
            </div>

            <div className="min-w-0 flex-1 pt-0.5 sm:pt-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1.5">
                <h1 className="text-[19px] sm:text-2xl md:text-3xl font-black text-white tracking-tight leading-tight truncate max-w-[145px] sm:max-w-none">
                  {user?.username}
                </h1>
                <UserBadge
                  user={user}
                  role={user?.role}
                  vipTier={user?.vip_info?.package_type || user?.vip_tier || vip?.name}
                  totalSpent={
                    user?.total_spent ||
                    (user?.total_points_earned ? user.total_points_earned * 1000 : 0)
                  }
                  size="md"
                />
                <span
                  className={`px-2 py-[3px] rounded-[7px] text-[10.5px] sm:text-[11px] font-extrabold border shrink-0 leading-none ${roleBadgeClasses}`}
                >
                  {roleBadgeLabel}
                </span>
              </div>

              {/* Status Pills */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs">
                <span className="inline-flex items-center gap-1.5 px-2 py-[3px] rounded-full bg-emerald-500/[0.13] border border-emerald-500/[0.28] text-emerald-400 font-bold leading-none">
                  <DashboardPulseDot color="emerald" size="xs" />
                  <span>Đã xác thực KYC</span>
                </span>
                <span className="text-zinc-400 text-[11.5px] sm:text-xs">
                  Đang có <b className="text-white font-extrabold font-mono">{activeOrdersCount}</b> đơn cày
                </span>
              </div>
            </div>
          </div>

          {/* Mobile Notification Bell inside Command Card (matches Mobile App 1:1) */}
          <Link
            href="/notifications"
            aria-label="Thông báo"
            className="lg:hidden relative w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-zinc-100 shrink-0 active:scale-90 transition-transform"
          >
            <Bell className="w-[17px] h-[17px]" />
            {unreadNotificationsCount > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] rounded-full bg-rose-500 border-[1.5px] border-[#0A1429] text-[9px] font-extrabold text-white flex items-center justify-center px-1 leading-none">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            ) : null}
          </Link>
        </div>

        {/* Quick Actions Bar — Đồng bộ 1:1 theo vai trò như trên App Mobile */}
        {isAdmin ? (
          <div className="flex flex-col gap-2.5 shrink-0 w-full lg:w-auto">
            {onOpenAdminPanel ? (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="w-full h-[46px] flex items-center justify-center gap-2 px-5 rounded-[14px] bg-gradient-to-r from-[#9333EA] to-[#4F46E5] hover:from-purple-500 hover:to-indigo-500 text-white text-[14.5px] font-extrabold shadow-[0_0_24px_rgba(147,51,234,0.38)] transition-all hover:scale-[1.01] active:scale-[0.97] cursor-pointer"
              >
                <Shield className="w-4 h-4 text-white shrink-0" />
                <span>Trung Tâm Quản Trị Admin</span>
              </button>
            ) : (
              <Link
                href="/admin/dashboard"
                className="w-full h-[46px] flex items-center justify-center gap-2 px-5 rounded-[14px] bg-gradient-to-r from-[#9333EA] to-[#4F46E5] hover:from-purple-500 hover:to-indigo-500 text-white text-[14.5px] font-extrabold shadow-[0_0_24px_rgba(147,51,234,0.38)] transition-all hover:scale-[1.01] active:scale-[0.97] cursor-pointer"
              >
                <Shield className="w-4 h-4 text-white shrink-0" />
                <span>Trung Tâm Quản Trị Admin</span>
              </Link>
            )}

            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/admin/disputes"
                className="h-[40px] flex items-center justify-center gap-1.5 px-2.5 rounded-[12px] bg-[#090D16]/60 hover:bg-zinc-900 border border-white/[0.11] hover:border-rose-500/40 text-zinc-100 text-[12px] font-bold transition-all active:scale-[0.95]"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span className="truncate">Khiếu nại</span>
              </Link>
              <Link
                href="/admin/withdrawals"
                className="h-[40px] flex items-center justify-center gap-1.5 px-2.5 rounded-[12px] bg-[#090D16]/60 hover:bg-zinc-900 border border-white/[0.11] hover:border-amber-500/40 text-zinc-100 text-[12px] font-bold transition-all active:scale-[0.95]"
              >
                <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">Rút tiền</span>
              </Link>
              <Link
                href="/admin/users"
                className="h-[40px] flex items-center justify-center gap-1.5 px-2.5 rounded-[12px] bg-[#090D16]/60 hover:bg-zinc-900 border border-white/[0.11] hover:border-cyan-500/40 text-zinc-100 text-[12px] font-bold transition-all active:scale-[0.95]"
              >
                <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">Users</span>
              </Link>
            </div>
          </div>
        ) : isBooster ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full lg:w-auto pt-2 lg:pt-0">
            <Link
              href="/booster/jobs"
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white text-xs sm:text-sm font-extrabold shadow-[0_0_20px_rgba(245,158,11,0.35)] transition-all hover:scale-[1.01] active:scale-[0.97] whitespace-nowrap cursor-pointer shrink-0"
            >
              <Briefcase className="w-4 h-4 text-white" />
              <span>Chợ Nhận Đơn &amp; Đơn Chỉ Định</span>
            </Link>
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 shrink-0">
              <Link
                href="/booster/services"
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#090D16]/75 hover:bg-zinc-900 border border-white/10 text-white text-xs sm:text-sm font-bold transition-all active:scale-[0.97] whitespace-nowrap"
              >
                <Sliders className="w-4 h-4 text-cyan-400" />
                <span>Booster Studio</span>
              </Link>
              <Link
                href="/wallet"
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#090D16]/75 hover:bg-zinc-900 border border-white/10 text-zinc-200 text-xs sm:text-sm font-bold transition-all active:scale-[0.97] whitespace-nowrap"
              >
                <Wallet className="w-4 h-4 text-zinc-400" />
                <span>Ví Tiền</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full lg:w-auto pt-2 lg:pt-0">
            <Link
              href="/orders/create"
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs sm:text-sm font-extrabold shadow-[0_0_20px_rgba(6,182,212,0.35)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] transition-all hover:scale-[1.01] active:scale-[0.97] whitespace-nowrap cursor-pointer shrink-0"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>Tạo Đơn Cày Mới</span>
            </Link>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenDeposit}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#090D16]/75 hover:bg-zinc-900 border border-white/10 hover:border-cyan-500/50 text-white text-xs sm:text-sm font-bold transition-all backdrop-blur-md shadow-sm whitespace-nowrap cursor-pointer active:scale-[0.97]"
              >
                <CreditCard className="w-4 h-4 text-cyan-400" />
                <span>Nạp VietQR</span>
              </button>

              <Link
                href="/wallet"
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#090D16]/75 hover:bg-zinc-900 border border-white/10 hover:border-zinc-600 text-zinc-200 hover:text-white text-xs sm:text-sm font-bold transition-all backdrop-blur-md shadow-sm whitespace-nowrap cursor-pointer active:scale-[0.97]"
              >
                <Wallet className="w-4 h-4 text-zinc-400" />
                <span>Ví Tiền</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
