'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Zap,
  FileText,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Briefcase,
  ListTodo,
  Wallet,
  UserCircle,
  Newspaper,
  LogOut,
  Home,
  CreditCard,
  AlertTriangle,
  Heart,
  DollarSign,
  ClipboardList,
  UserMinus,
  DoorOpen,
  UserCheck,
  Gamepad2,
  Crown,
  Gift,
  Globe,
  ChevronDown,
  Sparkles,
  Clapperboard,
  X
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { logout } from '@/lib/logout';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface SidebarProps {
  className?: string;
  onLinkClick?: () => void;
  onClose?: () => void;
}

const ADMIN_FOLDER_ROUTES: Record<string, string[]> = {
  ops: ['/admin/orders', '/admin/auto-dispatch', '/admin/boosters', '/admin/users', '/admin/disputes'],
  finance: ['/admin/transactions', '/admin/withdrawals', '/admin/deposits', '/admin/finance-v2'],
  marketing: ['/admin/vip', '/admin/events', '/admin/blogs', '/admin/marketing'],
  system: ['/admin/staffs', '/admin/games', '/admin/cron', '/admin/security', '/admin/traffic', '/admin/settings', '/admin/audit-logs'],
};

interface SidebarNavFolderProps {
  folderKey: string;
  title: string;
  icon?: any;
  badge?: string | number;
  isOpen: boolean;
  hasActiveChild?: boolean;
  onToggle: (key: string) => void;
  children: React.ReactNode;
}

function SidebarNavFolder({
  folderKey,
  title,
  icon: Icon,
  badge,
  isOpen,
  hasActiveChild = false,
  onToggle,
  children,
}: SidebarNavFolderProps) {
  return (
    <div className="pt-1.5 pb-0.5">
      <button
        type="button"
        onClick={() => onToggle(folderKey)}
        aria-expanded={isOpen}
        className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 group select-none cursor-pointer ${
          isOpen || hasActiveChild
            ? 'text-zinc-200 bg-white/[0.03] hover:bg-white/[0.06]'
            : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {Icon && (
            <Icon
              className={`w-4 h-4 transition-colors duration-200 shrink-0 ${
                hasActiveChild
                  ? 'text-cyan-400'
                  : isOpen
                    ? 'text-zinc-300 group-hover:text-cyan-400'
                    : 'text-zinc-500 group-hover:text-cyan-400'
              }`}
            />
          )}
          <span className="uppercase tracking-wider truncate text-[11px] font-black">{title}</span>
          {badge !== undefined && badge !== null && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-blue-500/20 text-blue-400 border border-blue-500/30 shrink-0">
              {badge}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 ${
            isOpen
              ? 'rotate-0 text-cyan-400/90'
              : '-rotate-90 text-zinc-500 group-hover:text-white'
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key={`folder-content-${folderKey}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.2, ease: 'easeOut' },
            }}
            className="overflow-hidden"
          >
            <motion.div
              initial={{ y: -6 }}
              animate={{ y: 0 }}
              exit={{ y: -4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={`mt-1 ml-2 pl-2 border-l space-y-0.5 pb-1 transition-colors duration-200 ${
                hasActiveChild ? 'border-cyan-500/35' : 'border-white/10'
              }`}
            >
              {children}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SidebarNavItemProps {
  href: string;
  icon: any;
  label: string;
  badge?: string | number;
  pathname: string;
  onLinkClick?: () => void;
  compact?: boolean;
}

function SidebarNavItem({
  href,
  icon: Icon,
  label,
  badge,
  pathname,
  onLinkClick,
  compact = false,
}: SidebarNavItemProps) {
  const isActive = pathname === href || pathname.startsWith(href + '/');
  return (
    <Link
      href={href}
      onClick={onLinkClick}
      className={`flex items-center justify-between gap-2 ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
      } rounded-xl transition-all duration-200 group ${
        isActive
          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
          : 'text-zinc-400 hover:bg-white/[0.05] hover:text-white'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon
          className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
            isActive ? 'text-white' : 'text-zinc-500 group-hover:text-white'
          }`}
        />
        <span className="text-[13.5px] font-medium truncate">{label}</span>
      </div>
      {badge !== undefined && badge !== null && (
        <span
          className={`px-2 py-0.5 text-[10px] font-black rounded-full transition-all shrink-0 shadow-sm ${
            isActive
              ? 'bg-white text-blue-600 shadow-white/20'
              : typeof badge === 'string'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : Number(badge) > 0
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse group-hover:bg-red-500 group-hover:text-white'
                  : 'hidden'
          }`}
        >
          {typeof badge === 'number' && badge > 99 ? '99+' : badge}
        </span>
      )}
    </Link>
  );
}

export default function Sidebar({ className = '', onLinkClick, onClose }: SidebarProps) {
  const [user, setUser] = useState<any>(null);
  const [showResignModal, setShowResignModal] = useState(false);
  const [jobsCount, setJobsCount] = useState<number>(0);
  const [pendingBoostersCount, setPendingBoostersCount] = useState<number>(0);
  const [pendingDisputesCount, setPendingDisputesCount] = useState<number>(0);
  const [pendingWithdrawalsCount, setPendingWithdrawalsCount] = useState<number>(0);
  const [pendingFinanceV2Count, setPendingFinanceV2Count] = useState<number>(0);
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({
    ops: true,
    finance: true,
    marketing: true,
    system: false,
  });
  const pathname = usePathname();
  const { t } = useLanguage();
  const router = useRouter();

  const toggleFolder = (key: string) => {
    setOpenFolders((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Tự động mở folder đang chứa route hiện tại khi điều hướng
  useEffect(() => {
    if (!pathname) return;
    for (const [folderKey, routes] of Object.entries(ADMIN_FOLDER_ROUTES)) {
      if (routes.some((r) => pathname === r || pathname.startsWith(r + '/'))) {
        setOpenFolders((prev) => (prev[folderKey] ? prev : { ...prev, [folderKey]: true }));
        break;
      }
    }
  }, [pathname]);

  useEffect(() => {
    const loadUser = () => {
      const userData = localStorage.getItem('user');
      if (userData) {
        try {
          setUser(JSON.parse(userData));
        } catch (e) {
          console.error("Failed to parse user data", e);
        }
      }
    };

    loadUser();

    // Lắng nghe sự kiện cập nhật user từ các component khác (Login, Profile, Admin approve...)
    window.addEventListener('user-updated', loadUser);

    return () => {
      window.removeEventListener('user-updated', loadUser);
    };
  }, []);

  // Đồng bộ số lượng việc làm trên Sàn việc làm từ sự kiện tập trung của DashboardLayout (tránh gọi trùng API)
  useEffect(() => {
    if (user?.role !== 'BOOSTER') return;

    const handleSyncCount = (e: any) => {
      if (typeof e.detail?.count === 'number') {
        setJobsCount(e.detail.count);
      }
    };

    window.addEventListener('booster-jobs-count-sync', handleSyncCount);
    window.addEventListener('booster-jobs-updated', handleSyncCount);

    return () => {
      window.removeEventListener('booster-jobs-count-sync', handleSyncCount);
      window.removeEventListener('booster-jobs-updated', handleSyncCount);
    };
  }, [user?.role]);

  // Lấy số lượng hồ sơ Booster, Tranh chấp và Rút tiền đang chờ duyệt cho Admin / Staff
  useEffect(() => {
    if (user?.role !== 'ADMIN' && user?.role !== 'STAFF') return;

    let isMounted = true;
    const fetchAdminBadges = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
        const staffPerms: string[] = Array.isArray(user?.staffPermissions) ? user.staffPermissions : [];
        const isAdmin = user?.role === 'ADMIN';

        const tasks: Array<Promise<void>> = [];

        if (isAdmin || staffPerms.includes('boosters')) {
          tasks.push(
            fetch('/api/admin/boosters?tab=applications', { headers })
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => {
                if (data?.success && Array.isArray(data.applications) && isMounted) {
                  setPendingBoostersCount(
                    data.applications.filter((a: any) => a.status === 'pending').length,
                  );
                }
              })
              .catch(() => {}),
          );
        }

        if (isAdmin || staffPerms.includes('disputes')) {
          tasks.push(
            fetch('/api/admin/disputes?status=PENDING', { headers })
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => {
                if (isMounted && data) {
                  const count = Array.isArray(data.disputes) ? data.disputes.length : 0;
                  setPendingDisputesCount(count);
                }
              })
              .catch(() => {}),
          );
        }

        if (isAdmin || staffPerms.includes('withdrawals')) {
          tasks.push(
            fetch('/api/admin/withdrawals?status=PENDING&limit=1', { headers })
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => {
                if (isMounted && data) {
                  const count =
                    typeof data.pagination?.total === 'number'
                      ? data.pagination.total
                      : Array.isArray(data.withdrawals)
                        ? data.withdrawals.length
                        : 0;
                  setPendingWithdrawalsCount(count);
                }
              })
              .catch(() => {}),
          );
        }

        if (isAdmin || staffPerms.includes('withdrawals') || staffPerms.includes('transactions')) {
          tasks.push(
            fetch('/api/finance-v2/admin/queue', { headers })
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => {
                if (isMounted && data?.success) {
                  const pCount = Array.isArray(data.payouts)
                    ? data.payouts.filter((p: any) => p.status === 'PENDING').length
                    : 0;
                  const rCount = Array.isArray(data.refunds)
                    ? data.refunds.filter((r: any) => ['PENDING', 'PROCESSING'].includes(r.status)).length
                    : 0;
                  setPendingFinanceV2Count(pCount + rCount);
                }
              })
              .catch(() => {}),
          );
        }

        await Promise.allSettled(tasks);
      } catch {}
    };

    fetchAdminBadges();

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchAdminBadges();
    }, 25000);
    window.addEventListener('focus', fetchAdminBadges);
    window.addEventListener('admin-badges-updated', fetchAdminBadges);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('focus', fetchAdminBadges);
      window.removeEventListener('admin-badges-updated', fetchAdminBadges);
    };
  }, [user?.role, user?.staffPermissions]);

  const handleResign = async () => {
    try {
      const res = await fetch('/api/boosters/resign', { method: 'POST' });
      if (res.ok) {
        toast.success("Đã hủy tư cách Booster thành công.");
        const userStr = localStorage.getItem('user');
        if (userStr) {
          const user = JSON.parse(userStr);
          user.role = 'CUSTOMER';
          localStorage.setItem('user', JSON.stringify(user));
          window.dispatchEvent(new Event('user-updated'));
        }
        router.push('/dashboard');
      } else {
        throw new Error();
      }
    } catch {
      toast.error("Lỗi khi thực hiện yêu cầu.");
    }
    setShowResignModal(false);
  };

  if (!user) return null;

  const isFolderActive = (folderKey: string) => {
    const routes = ADMIN_FOLDER_ROUTES[folderKey] || [];
    return routes.some((r) => pathname === r || pathname.startsWith(r + '/'));
  };

  return (
    <aside className={`w-64 bg-zinc-900/90 backdrop-blur-xl border-r border-white/5 h-dvh fixed top-0 left-0 flex flex-col overflow-hidden transition-transform duration-300 z-50 ${className}`}>
      {/* Logo Area (cố định trên cùng, không bị cuộn mất) */}
      <div className="flex h-20 items-center justify-between px-6 border-b border-white/5 shrink-0">
        <Link href="/" className="flex items-center gap-3" suppressHydrationWarning>
          <div className="relative h-8 w-8 overflow-hidden rounded-lg shrink-0">
            <Image
              fill
              src="/logo.png"
              alt="Logo"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            LEO<span className="text-cyan-400">RANK</span>
          </span>
        </Link>

        {/* Mobile Close Button */}
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Đóng Menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation Container với thanh cuộn mảnh tối màu tinh gọn */}
      <nav className="sidebar-scrollbar flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1">
        <SidebarNavItem href="/" icon={Home} label={t('backToHome')} pathname={pathname} onLinkClick={onLinkClick} />

        {/* --- CUSTOMER MENU --- */}
        {(user.role === 'CUSTOMER' || !user.role) && (
          <>
            <SidebarNavItem href="/dashboard" icon={LayoutDashboard} label={t('dashboard')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/services" icon={Zap} label={t('rentNow')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/orders" icon={FileText} label={t('orders')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/vip" icon={Crown} label={t('vipMember')} badge="HOT" pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/wallet" icon={Wallet} label={t('wallet')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/loyalty" icon={Gift} label={t('loyalty')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/favorites" icon={Heart} label={t('favorites')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/profile" icon={UserCircle} label={t('profile')} pathname={pathname} onLinkClick={onLinkClick} />
          </>
        )}

        {/* --- BOOSTER MENU --- */}
        {user.role === 'BOOSTER' && (
          <>
            <div className="px-3.5 py-2 text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">{t('boosterZone')}</div>
            <SidebarNavItem href="/booster/dashboard" icon={LayoutDashboard} label={t('dashboard')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/booster/jobs" icon={Briefcase} label={t('jobMarket')} badge={jobsCount} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/booster/my-orders" icon={ListTodo} label={t('myActiveJobs')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/booster/services" icon={Zap} label={t('manageServices')} pathname={pathname} onLinkClick={onLinkClick} />
            <div className="my-2 border-t border-white/5" />
            <SidebarNavItem href="/wallet" icon={Wallet} label={t('wallet')} pathname={pathname} onLinkClick={onLinkClick} />
            <SidebarNavItem href="/profile" icon={UserCircle} label={t('profile')} pathname={pathname} onLinkClick={onLinkClick} />
            <button
              onClick={() => setShowResignModal(true)}
              className="flex w-full items-center gap-3 px-3.5 py-2.5 rounded-xl text-red-400 hover:bg-red-500/10 transition-all duration-200 group cursor-pointer"
            >
              <DoorOpen className="w-4 h-4 shrink-0" />
              <span className="text-sm font-medium">Gỡ Quyền Booster</span>
            </button>
          </>
        )}

        {/* --- STAFF MENU (PHÂN NHÓM FOLDER THEO QUYỀN ĐỘNG) --- */}
        {user.role === 'STAFF' && (() => {
          const staffPerms: string[] = Array.isArray(user.staff_permissions) && user.staff_permissions.length > 0
            ? user.staff_permissions
            : ['users', 'disputes', 'deposits', 'cron', 'settings', 'blogs'];

          const hasOps = ['orders', 'boosters', 'users', 'disputes'].some((p) => staffPerms.includes(p));
          const hasFinance = ['transactions', 'withdrawals', 'deposits'].some((p) => staffPerms.includes(p));
          const hasMarketing = ['vip', 'blogs'].some((p) => staffPerms.includes(p));
          const hasSystem = ['cron', 'games', 'settings'].some((p) => staffPerms.includes(p));

          return (
            <>
              <div className="px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider mb-1 text-blue-400 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Nhân Viên Vận Hành</span>
              </div>

              {hasOps && (
                <SidebarNavFolder
                  folderKey="ops"
                  title="Vận Hành & Đơn Hàng"
                  icon={ClipboardList}
                  badge={pendingBoostersCount > 0 ? pendingBoostersCount : undefined}
                  isOpen={!!openFolders.ops}
                  hasActiveChild={isFolderActive('ops')}
                  onToggle={toggleFolder}
                >
                  {staffPerms.includes('orders') && <SidebarNavItem compact href="/admin/orders" icon={ClipboardList} label={t('manageOrders')} pathname={pathname} onLinkClick={onLinkClick} />}
                  {staffPerms.includes('boosters') && (
                    <SidebarNavItem
                      compact
                      href="/admin/boosters"
                      icon={ShieldAlert}
                      label={t('manageBoosters')}
                      badge={pendingBoostersCount > 0 ? pendingBoostersCount : undefined}
                      pathname={pathname}
                      onLinkClick={onLinkClick}
                    />
                  )}
                  {staffPerms.includes('users') && <SidebarNavItem compact href="/admin/users" icon={Users} label={t('manageCustomers')} pathname={pathname} onLinkClick={onLinkClick} />}
                  {staffPerms.includes('disputes') && (
                    <SidebarNavItem
                      compact
                      href="/admin/disputes"
                      icon={AlertTriangle}
                      label="Quản lý Tranh chấp"
                      badge={pendingDisputesCount > 0 ? pendingDisputesCount : undefined}
                      pathname={pathname}
                      onLinkClick={onLinkClick}
                    />
                  )}
                </SidebarNavFolder>
              )}

              {hasFinance && (
                <SidebarNavFolder
                  folderKey="finance"
                  title="Tài Chính & Kế Toán"
                  icon={DollarSign}
                  badge={pendingWithdrawalsCount + pendingFinanceV2Count > 0 ? pendingWithdrawalsCount + pendingFinanceV2Count : undefined}
                  isOpen={!!openFolders.finance}
                  hasActiveChild={isFolderActive('finance')}
                  onToggle={toggleFolder}
                >
                  {staffPerms.includes('transactions') && <SidebarNavItem compact href="/admin/transactions" icon={CreditCard} label={t('manageTransactions')} pathname={pathname} onLinkClick={onLinkClick} />}
                  {staffPerms.includes('withdrawals') && (
                    <SidebarNavItem
                      compact
                      href="/admin/withdrawals"
                      icon={Wallet}
                      label="Quản lý Rút tiền"
                      badge={pendingWithdrawalsCount > 0 ? pendingWithdrawalsCount : undefined}
                      pathname={pathname}
                      onLinkClick={onLinkClick}
                    />
                  )}
                  {staffPerms.includes('deposits') && <SidebarNavItem compact href="/admin/deposits" icon={DollarSign} label="Quản lý Tiền cọc" pathname={pathname} onLinkClick={onLinkClick} />}
                  {(staffPerms.includes('withdrawals') || staffPerms.includes('transactions')) && (
                    <SidebarNavItem
                      compact
                      href="/admin/finance-v2"
                      icon={ShieldCheck}
                      label="Đối soát Model B"
                      badge={pendingFinanceV2Count > 0 ? pendingFinanceV2Count : 'V2'}
                      pathname={pathname}
                      onLinkClick={onLinkClick}
                    />
                  )}
                </SidebarNavFolder>
              )}

              {hasMarketing && (
                <SidebarNavFolder
                  folderKey="marketing"
                  title="Marketing & Sự Kiện"
                  icon={Sparkles}
                  isOpen={!!openFolders.marketing}
                  hasActiveChild={isFolderActive('marketing')}
                  onToggle={toggleFolder}
                >
                  {staffPerms.includes('vip') && <SidebarNavItem compact href="/admin/vip" icon={Crown} label="Hội Viên VIP" pathname={pathname} onLinkClick={onLinkClick} />}
                  {staffPerms.includes('blogs') && <SidebarNavItem compact href="/admin/blogs" icon={Newspaper} label={t('manageBlogs')} pathname={pathname} onLinkClick={onLinkClick} />}
                </SidebarNavFolder>
              )}

              {hasSystem && (
                <SidebarNavFolder
                  folderKey="system"
                  title="Hệ Thống & Kỹ Thuật"
                  icon={Settings}
                  isOpen={!!openFolders.system}
                  hasActiveChild={isFolderActive('system')}
                  onToggle={toggleFolder}
                >
                  {staffPerms.includes('cron') && <SidebarNavItem compact href="/admin/cron" icon={ListTodo} label="Quản Lý Cron" pathname={pathname} onLinkClick={onLinkClick} />}
                  {staffPerms.includes('games') && <SidebarNavItem compact href="/admin/games" icon={Gamepad2} label="Cấu hình Tựa Game" pathname={pathname} onLinkClick={onLinkClick} />}
                  {staffPerms.includes('settings') && <SidebarNavItem compact href="/admin/settings" icon={Settings} label={t('systemSettings')} pathname={pathname} onLinkClick={onLinkClick} />}
                </SidebarNavFolder>
              )}
            </>
          );
        })()}

        {/* --- ADMIN MENU (PHÂN NHÓM FOLDER CHA / FOLDER CON GỌN GÀNG) --- */}
        {user.role === 'ADMIN' && (
          <>
            <div className="px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider mb-1 text-amber-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>Quản Trị Viên (Admin)</span>
              </span>
            </div>

            <SidebarNavItem href="/admin/dashboard" icon={LayoutDashboard} label={t('dashboard')} pathname={pathname} onLinkClick={onLinkClick} />

            {/* Folder 1: Vận hành & Đơn hàng */}
            <SidebarNavFolder
              folderKey="ops"
              title="Vận Hành & Đơn Hàng"
              icon={ClipboardList}
              badge={
                pendingBoostersCount + pendingDisputesCount > 0
                  ? pendingBoostersCount + pendingDisputesCount
                  : undefined
              }
              isOpen={!!openFolders.ops}
              hasActiveChild={isFolderActive('ops')}
              onToggle={toggleFolder}
            >
              <SidebarNavItem compact href="/admin/orders" icon={ClipboardList} label={t('manageOrders')} pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/auto-dispatch" icon={Zap} label="Điều Phối Tự Động" badge="Mới" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem
                compact
                href="/admin/boosters"
                icon={ShieldAlert}
                label={t('manageBoosters')}
                badge={pendingBoostersCount > 0 ? pendingBoostersCount : undefined}
                pathname={pathname}
                onLinkClick={onLinkClick}
              />
              <SidebarNavItem compact href="/admin/users" icon={Users} label={t('manageCustomers')} pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem
                compact
                href="/admin/disputes"
                icon={AlertTriangle}
                label="Quản lý Tranh chấp"
                badge={pendingDisputesCount > 0 ? pendingDisputesCount : undefined}
                pathname={pathname}
                onLinkClick={onLinkClick}
              />
            </SidebarNavFolder>

            {/* Folder 2: Tài chính & Kế toán */}
            <SidebarNavFolder
              folderKey="finance"
              title="Tài Chính & Kế Toán"
              icon={DollarSign}
              badge={pendingWithdrawalsCount + pendingFinanceV2Count > 0 ? pendingWithdrawalsCount + pendingFinanceV2Count : undefined}
              isOpen={!!openFolders.finance}
              hasActiveChild={isFolderActive('finance')}
              onToggle={toggleFolder}
            >
              <SidebarNavItem compact href="/admin/transactions" icon={CreditCard} label={t('manageTransactions')} pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem
                compact
                href="/admin/withdrawals"
                icon={Wallet}
                label="Quản lý Rút tiền"
                badge={pendingWithdrawalsCount > 0 ? pendingWithdrawalsCount : undefined}
                pathname={pathname}
                onLinkClick={onLinkClick}
              />
              <SidebarNavItem compact href="/admin/deposits" icon={DollarSign} label="Quản lý Tiền cọc & Nạp" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem
                compact
                href="/admin/finance-v2"
                icon={ShieldCheck}
                label="Đối soát Model B"
                badge={pendingFinanceV2Count > 0 ? pendingFinanceV2Count : 'V2'}
                pathname={pathname}
                onLinkClick={onLinkClick}
              />
            </SidebarNavFolder>

            {/* Folder 3: Marketing & Sự kiện */}
            <SidebarNavFolder
              folderKey="marketing"
              title="Marketing & Sự Kiện"
              icon={Sparkles}
              isOpen={!!openFolders.marketing}
              hasActiveChild={isFolderActive('marketing')}
              onToggle={toggleFolder}
            >
              <SidebarNavItem compact href="/admin/vip" icon={Crown} label="Hội Viên VIP" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/events" icon={Gift} label="Sự Kiện & Ngân Sách" badge="Mới" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/blogs" icon={Newspaper} label={t('manageBlogs')} pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/marketing" icon={Clapperboard} label="Video Studio & Auto-Post" badge="Mới" pathname={pathname} onLinkClick={onLinkClick} />
            </SidebarNavFolder>

            {/* Folder 4: Hệ thống & Kỹ thuật */}
            <SidebarNavFolder
              folderKey="system"
              title="Hệ Thống & Kỹ Thuật"
              icon={Settings}
              isOpen={!!openFolders.system}
              hasActiveChild={isFolderActive('system')}
              onToggle={toggleFolder}
            >
              <SidebarNavItem compact href="/admin/staffs" icon={UserCheck} label="Quản lý Nhân Viên" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/games" icon={Gamepad2} label="Cấu hình Tựa Game" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/cron" icon={ListTodo} label="Quản Lý Cron" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/security" icon={Shield} label="Bảo Mật & Sức Khỏe" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/traffic" icon={Globe} label="Lưu lượng & SEO Traffic" pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/settings" icon={Settings} label={t('systemSettings')} pathname={pathname} onLinkClick={onLinkClick} />
              <SidebarNavItem compact href="/admin/audit-logs" icon={ListTodo} label={t('auditLogs')} pathname={pathname} onLinkClick={onLinkClick} />
            </SidebarNavFolder>
          </>
        )}
      </nav>

      {/* Footer cố định dưới cùng */}
      <div className="p-3.5 border-t border-white/5 shrink-0 bg-zinc-900/95">
        <button
          onClick={() => { logout(); }}
          className="flex w-full items-center gap-3 px-3.5 py-2.5 rounded-xl text-red-400 hover:bg-red-500/10 transition-all duration-200 group cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span className="text-sm font-medium">{t('logout')}</span>
        </button>
      </div>

      {/* Resign Confirmation Modal */}
      <Dialog open={showResignModal} onOpenChange={setShowResignModal}>
        <DialogContent className="bg-zinc-900 border-red-500/20 text-white sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-xl text-red-500 flex items-center gap-2">
              <AlertTriangle /> Gỡ quyền Booster
            </DialogTitle>
            <DialogDescription className="text-zinc-300 pt-4 text-base font-medium">
              Bạn có chắc muốn ngừng làm Booster?
            </DialogDescription>
          </DialogHeader>

          <div className="bg-zinc-950/50 p-4 rounded-lg border border-white/5 text-sm text-zinc-400 space-y-2">
            <p className="font-semibold text-zinc-300">Sau khi xác nhận:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Bạn sẽ được hoàn lại tiền cọc</li>
              <li>Bạn sẽ không nhận được đơn mới</li>
              <li>Các đơn đang làm vẫn phải hoàn thành</li>
              <li>Bạn sẽ trở lại tài khoản Khách hàng</li>
            </ul>
          </div>

          <DialogFooter className="mt-4 flex gap-2">
            <Button variant="ghost" onClick={() => setShowResignModal(false)} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white">Hủy</Button>
            <Button onClick={handleResign} className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold">Xác nhận</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
