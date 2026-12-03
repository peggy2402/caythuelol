'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  DollarSign,
  Gamepad2,
  Star,
  MessageSquare,
  X,
  Crown,
  Zap,
  Newspaper,
  Sparkles,
} from 'lucide-react';

export interface ActivityFeedItem {
  id: string;
  type: 'DEPOSIT' | 'ORDER' | 'REVIEW' | 'COMMENT' | 'BOOSTER_JOIN' | 'VIP_UPGRADE' | 'BLOG_PUBLISH';
  badge: string;
  badgeColor: 'emerald' | 'amber' | 'yellow' | 'blue' | 'purple' | 'cyan';
  username: string;
  actionText: string;
  highlight: string;
  timeAgo: string;
  createdAt: string;
}

// Danh sách allowlist các trang công khai được phép hiển thị Live Activity Toast.
// Tuyệt đối KHÔNG hiển thị và KHÔNG gọi /api/activity/feed trên các trang Dashboard (Customer / Booster / Admin).
const ALLOWED_ROUTE_PREFIXES = [
  '/services',
  '/vip',
  '/download',
  '/boosters',
  '/blogs',
];

function isAllowedActivityRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === '/') return true;
  return ALLOWED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export default function LiveActivityToast() {
  const pathname = usePathname();
  const [feed, setFeed] = useState<ActivityFeedItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(false);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  // Chỉ bật Live Activity Toast trên các trang chính theo allowlist và ẩn hoàn toàn trên thiết bị di động (< 768px)
  const isAllowedRoute = isAllowedActivityRoute(pathname);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const syncViewport = () => {
      const desktop = mq.matches;
      setIsDesktopViewport(desktop);
      if (!desktop) {
        setVisible(false);
      }
    };
    syncViewport();
    mq.addEventListener('change', syncViewport);
    return () => mq.removeEventListener('change', syncViewport);
  }, []);

  // Kiểm tra trạng thái đăng nhập từ localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isAllowedRoute || !isDesktopViewport) {
      setVisible(false);
      return;
    }
    const token = localStorage.getItem('token');
    setIsAuthenticated(Boolean(token));
  }, [pathname, isAllowedRoute, isDesktopViewport]);

  // Lấy dữ liệu feed từ Backend API (kèm Bearer Token)
  const fetchFeed = async () => {
    if (!isAllowedRoute || !isDesktopViewport || typeof window === 'undefined') return;
    const token = localStorage.getItem('token');
    if (!token) {
      setFeed([]);
      setVisible(false);
      return;
    }

    try {
      const res = await fetch('/api/activity/feed', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });

      if (res.status === 401 || res.status === 403) {
        // Token không hợp lệ hoặc chưa đăng nhập
        setFeed([]);
        setVisible(false);
        return;
      }

      if (res.ok) {
        const json = await res.json();
        // Nếu hệ thống đang trong Chế độ Bảo trì (Maintenance Mode)
        if (json.maintenance || json.meta?.maintenance) {
          setIsMaintenance(true);
          setFeed([]);
          setVisible(false);
          return;
        }

        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setFeed(json.data);
          setIsMaintenance(false);
        } else if (json.data && json.data.length === 0) {
          setFeed([]);
          setVisible(false);
        }
      }
    } catch {
      // Bỏ qua lỗi ngầm
    }
  };

  useEffect(() => {
    if (!isAllowedRoute || !isDesktopViewport || isMaintenance || !isAuthenticated) return;

    fetchFeed();
    // Tự động làm mới dữ liệu feed sau mỗi 3 phút
    const refreshInterval = setInterval(() => {
      fetchFeed();
    }, 3 * 60 * 1000);

    return () => clearInterval(refreshInterval);
  }, [isAllowedRoute, isDesktopViewport, isMaintenance, isAuthenticated]);

  // Vòng lặp hiển thị ticker từ dưới lên bên trái (chỉ trên Desktop)
  useEffect(() => {
    if (!isAllowedRoute || !isDesktopViewport || feed.length === 0) return;

    let showTimeout: NodeJS.Timeout;
    let hideTimeout: NodeJS.Timeout;

    const scheduleNext = (delayMs: number) => {
      showTimeout = setTimeout(() => {
        if (!isPausedRef.current) {
          setVisible(true);

          // Giữ thông báo hiển thị 5 giây
          hideTimeout = setTimeout(() => {
            setVisible(false);
            setCurrentIndex((prev) => (prev + 1) % feed.length);

            // Thời gian chờ ngẫu nhiên giữa 2 lần xuất hiện (6s - 11s)
            const nextDelay = Math.floor(Math.random() * 5000) + 6000;
            scheduleNext(nextDelay);
          }, 5000);
        } else {
          scheduleNext(3000);
        }
      }, delayMs);
    };

    // Lần xuất hiện đầu tiên sau 3 giây khi vào trang
    scheduleNext(3000);

    return () => {
      clearTimeout(showTimeout);
      clearTimeout(hideTimeout);
    };
  }, [isAllowedRoute, isDesktopViewport, feed]);

  const handleDismiss = () => {
    setVisible(false);
    setCurrentIndex((prev) => (prev + 1) % (feed.length || 1));
  };

  if (!isAllowedRoute || !isDesktopViewport || isMaintenance || !isAuthenticated || feed.length === 0) {
    return null;
  }

  const currentItem = feed[currentIndex] || feed[0];

  // Render icon theo loại hành động
  const renderIcon = () => {
    switch (currentItem.type) {
      case 'DEPOSIT':
        return <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 stroke-[2.5]" />;
      case 'ORDER':
        return <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />;
      case 'REVIEW':
        return <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-400 fill-yellow-400" />;
      case 'COMMENT':
        return <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400" />;
      case 'VIP_UPGRADE':
        return <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 fill-amber-300" />;
      case 'BOOSTER_JOIN':
        return <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-400 fill-purple-400" />;
      case 'BLOG_PUBLISH':
        return <Newspaper className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />;
    }
  };

  // Khối icon box bo góc chuẩn dark mode
  const getIconBoxStyle = () => {
    switch (currentItem.type) {
      case 'ORDER':
        return 'bg-[#241a0d] border-[#4a3416]';
      case 'REVIEW':
        return 'bg-[#231e0d] border-[#483c16]';
      case 'COMMENT':
        return 'bg-[#0d1b2a] border-[#1b3a5b]';
      case 'VIP_UPGRADE':
        return 'bg-[#281c0d] border-[#5a3e18]';
      case 'BOOSTER_JOIN':
        return 'bg-[#1c0f2b] border-[#421d66]';
      case 'BLOG_PUBLISH':
        return 'bg-[#0c222b] border-[#194c5e]';
      case 'DEPOSIT':
      default:
        return 'bg-[#0e211b] border-[#18483b]';
    }
  };

  // Badge màu sắc trên hàng 2
  const getBadgeStyle = () => {
    switch (currentItem.type) {
      case 'ORDER':
        return 'bg-[#251809] text-amber-400 border-[#4a3416]';
      case 'REVIEW':
        return 'bg-[#241d08] text-yellow-400 border-[#483c16]';
      case 'COMMENT':
        return 'bg-[#0b1a29] text-blue-400 border-[#1a3857]';
      case 'VIP_UPGRADE':
        return 'bg-[#281b0a] text-amber-300 border-[#5a3e18]';
      case 'BOOSTER_JOIN':
        return 'bg-[#1d0d2e] text-purple-400 border-[#421d66]';
      case 'BLOG_PUBLISH':
        return 'bg-[#0a2029] text-cyan-400 border-[#18495a]';
      case 'DEPOSIT':
      default:
        return 'bg-[#0c2920] text-emerald-400 border-[#154d3e]';
    }
  };

  // Màu chữ giá trị nổi bật
  const getHighlightColor = () => {
    switch (currentItem.type) {
      case 'ORDER':
        return 'text-amber-400';
      case 'REVIEW':
        return 'text-yellow-400';
      case 'COMMENT':
        return 'text-blue-400';
      case 'VIP_UPGRADE':
        return 'text-amber-300';
      case 'BOOSTER_JOIN':
        return 'text-purple-300';
      case 'BLOG_PUBLISH':
        return 'text-cyan-400';
      case 'DEPOSIT':
      default:
        return 'text-emerald-400';
    }
  };

  return (
    <div className="hidden md:block fixed bottom-5 left-5 z-[60] pointer-events-none select-none transition-all duration-200">
      <AnimatePresence>
        {visible && currentItem && (
          <motion.div
            key={currentItem.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="pointer-events-auto relative flex items-center gap-2.5 pl-2.5 pr-7 py-2 max-w-[320px] rounded-xl bg-[#0b0f14]/92 border border-zinc-800/80 shadow-[0_10px_30px_rgba(0,0,0,0.65)] backdrop-blur-md overflow-hidden"
          >
            {/* Khối icon bên trái thu gọn */}
            <div
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center shrink-0 ${getIconBoxStyle()}`}
            >
              {renderIcon()}
            </div>

            {/* Nội dung thông báo siêu tối giản */}
            <div className="flex-1 min-w-0">
              {/* Dòng 1: Username + Hành động */}
              <div className="flex items-center gap-1 leading-none">
                <span className="font-bold text-white text-[11.5px] sm:text-[12px] tracking-tight shrink-0">
                  {currentItem.username}
                </span>
                <span className="text-zinc-400 text-[11px] sm:text-[11.5px] truncate">
                  {currentItem.actionText}
                </span>
              </div>

              {/* Dòng 2: Badge + Highlight + Time */}
              <div className="flex items-center gap-1.5 mt-1 leading-none">
                <span
                  className={`inline-block px-1 py-0.5 rounded text-[8.5px] sm:text-[9.5px] font-bold tracking-wider uppercase border shrink-0 ${getBadgeStyle()}`}
                >
                  {currentItem.badge}
                </span>
                <span
                  className={`font-bold text-[11px] sm:text-[12px] tracking-tight truncate max-w-[110px] sm:max-w-[140px] ${getHighlightColor()}`}
                >
                  {currentItem.highlight}
                </span>
                <span className="text-zinc-500 text-[10px] sm:text-[10.5px] font-normal shrink-0">
                  · {currentItem.timeAgo}
                </span>
              </div>
            </div>

            {/* Nút đóng thông báo nhỏ gọn */}
            <button
              type="button"
              onClick={handleDismiss}
              title="Đóng thông báo"
              className="absolute top-1.5 right-1.5 text-zinc-500 hover:text-zinc-300 p-0.5 rounded transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
