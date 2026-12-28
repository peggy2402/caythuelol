'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

import DashboardHeader from './DashboardHeader';
import ActiveOrderSpotlight from './ActiveOrderSpotlight';
import MetricsCards from './MetricsCards';
import QuickServicesHub from './QuickServicesHub';
import RecentOrdersTable, { Order } from './RecentOrdersTable';
import DepositModal from './DepositModal';
import { DashboardFadeSlideIn } from './DashboardMotion';

interface MobileAdminOverviewProps {
  /** Render nội dung Trung tâm Tài chính & Kế toán đầy đủ khi Admin chuyển sang tab Tài chính trên mobile */
  financeContent: React.ReactNode;
}

/**
 * Giao diện Tổng quan trên Mobile cho Admin/Staff — đồng bộ 1:1 với App Mobile (`DashboardScreen.tsx`):
 * - Mặc định hiển thị Command Center Mobile (Thẻ Admin + Khiếu nại/Rút tiền/Users + Spotlight Đang Cày + 4 Metrics + Đặt Dịch Vụ Nhanh + Lịch Sử Đơn Hàng) với biên đạo animation 60–120fps.
 * - Khi chạm "Trung Tâm Quản Trị Admin" (hoặc pill "Tài chính & Kế toán"), chuyển mượt sang đầy đủ Sổ cái / Thu-Chi / Công nợ / Top 100.
 */
export default function MobileAdminOverview({ financeContent }: MobileAdminOverviewProps) {
  const [mobileView, setMobileView] = useState<'OVERVIEW' | 'FINANCE'>('OVERVIEW');
  const [user, setUser] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bankConfig, setBankConfig] = useState<any>(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch {
        // Ignore invalid localStorage cache
      }
    }

    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

    const fetchMobileOverviewData = async () => {
      try {
        const [ordersRes, profileRes, walletRes, notiRes] = await Promise.all([
          fetch('/api/admin/orders?page=1&limit=30', { headers }),
          fetch('/api/user/profile', { headers }),
          fetch('/api/wallet', { headers }),
          fetch('/api/notifications?limit=20', { headers }),
        ]);

        if (ordersRes.ok) {
          const data = await ordersRes.json();
          setOrders(data.orders || data.data || []);
        }
        if (profileRes.ok) {
          const profileData = await profileRes.json();
          const fresh = profileData?.user || profileData;
          if (fresh && (fresh._id || fresh.username)) {
            setUser((prev: any) => ({ ...prev, ...fresh }));
          }
        }
        if (walletRes.ok) {
          const walletData = await walletRes.json();
          if (walletData?.bankInfo) {
            setBankConfig(walletData.bankInfo);
          }
        }
        if (notiRes.ok) {
          const notiData = await notiRes.json();
          const list = Array.isArray(notiData?.notifications) ? notiData.notifications : [];
          setUnreadNotificationsCount(
            typeof notiData?.unreadCount === 'number'
              ? notiData.unreadCount
              : list.filter((n: any) => !n.isRead).length
          );
        }
      } catch {
        // Non-blocking: financial stats still work normally
      }
    };

    void fetchMobileOverviewData();
  }, []);

  const activeOrders = orders.filter((o) =>
    ['IN_PROGRESS', 'PAID', 'APPROVED', 'WAITING_ACCEPTANCE'].includes(o.status)
  );
  const completedOrders = orders.filter((o) =>
    ['COMPLETED', 'SETTLED'].includes(o.status)
  );
  const totalSpent = completedOrders.reduce(
    (sum, o) => sum + (o.pricing?.total_amount || 0),
    0
  );
  const spotlightOrder = activeOrders[0] || null;

  const effectivePoints = Math.max(totalSpent / 1000, user?.total_points_earned || 0);
  const vip =
    effectivePoints >= 5000
      ? {
          name: 'VIP Kim Cương',
          discount: '15%',
          color: 'text-cyan-300',
          bg: 'bg-cyan-950/50 border-cyan-500/40',
        }
      : effectivePoints >= 2000
        ? {
            name: 'VIP Vàng',
            discount: '10%',
            color: 'text-amber-300',
            bg: 'bg-amber-950/50 border-amber-500/40',
          }
        : effectivePoints >= 500
          ? {
              name: 'VIP Bạc',
              discount: '5%',
              color: 'text-slate-200',
              bg: 'bg-slate-900/60 border-slate-600/40',
            }
          : {
              name: 'Thành Viên',
              discount: '0%',
              color: 'text-zinc-400',
              bg: 'bg-zinc-900 border-zinc-800',
            };

  return (
    <div className="lg:hidden pb-8 max-w-[560px] mx-auto">
      <AnimatePresence mode="wait">
        {mobileView === 'OVERVIEW' ? (
          <motion.div
            key="mobile-admin-overview"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3.5"
          >
            {/* 1. Command Center Header Card */}
            <DashboardFadeSlideIn delay={0}>
              <DashboardHeader
                user={user || { username: 'admin', role: 'ADMIN' }}
                activeOrdersCount={activeOrders.length}
                unreadNotificationsCount={unreadNotificationsCount}
                vip={vip}
                onOpenDeposit={() => setIsDepositModalOpen(true)}
                onOpenAdminPanel={() => setMobileView('FINANCE')}
              />
            </DashboardFadeSlideIn>

            {/* 2. Spotlight Active Order */}
            {spotlightOrder ? (
              <DashboardFadeSlideIn delay={0.06}>
                <ActiveOrderSpotlight spotlightOrder={spotlightOrder} />
              </DashboardFadeSlideIn>
            ) : null}

            {/* 3. Core Metrics 2×2 Grid */}
            <DashboardFadeSlideIn delay={0.11}>
              <MetricsCards
                walletBalance={user?.wallet_balance || 0}
                activeOrdersCount={activeOrders.length}
                completedOrdersCount={completedOrders.length}
                totalSpent={totalSpent}
                vipDiscount={vip.discount}
                ordersHref="/admin/orders"
                onOpenDeposit={() => setIsDepositModalOpen(true)}
              />
            </DashboardFadeSlideIn>

            {/* 4. Đặt Dịch Vụ Cày Nhanh (2×2 Grid) */}
            <DashboardFadeSlideIn delay={0.16}>
              <QuickServicesHub />
            </DashboardFadeSlideIn>

            {/* 5. Lịch Sử Đơn Hàng Gần Đây */}
            <DashboardFadeSlideIn delay={0.21}>
              <RecentOrdersTable orders={orders} ordersHref="/admin/orders" />
            </DashboardFadeSlideIn>
          </motion.div>
        ) : (
          <motion.div
            key="mobile-admin-finance"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            {/* Thanh chuyển nhanh quay lại Tổng quan Mobile */}
            <div className="flex items-center justify-between gap-2 p-1.5 rounded-2xl bg-[#0C1018] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setMobileView('OVERVIEW')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 active:scale-[0.96] transition-all cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Tổng quan</span>
              </button>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-[11px] font-bold text-purple-300">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Tài chính &amp; Kế toán</span>
              </div>
            </div>

            {financeContent}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Deposit Modal */}
      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        user={user}
        bankConfig={bankConfig}
        onSuccess={(newBalance) => {
          setUser((prev: any) => ({ ...prev, wallet_balance: newBalance }));
        }}
      />
    </div>
  );
}
