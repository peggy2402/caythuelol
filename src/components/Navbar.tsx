'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Menu,
  User,
  Wallet,
  LogOut,
  LayoutDashboard,
  FileText,
  ChevronDown,
  X,
  ShieldAlert,
  Users,
  Newspaper,
  Settings,
  Briefcase,
  ListTodo,
  Zap,
  Trophy,
  Bell,
  Heart,
  Crown,
  AlertTriangle,
  DoorOpen,
  Power,
  Check,
  Download,
  Headphones,
  Gamepad2,
  Clapperboard,
  LayoutGrid,
} from 'lucide-react';
import { useLanguage, Language } from '../lib/i18n';
import UserBadge from '@/components/UserBadge';
import { useRouter, usePathname } from 'next/navigation';
import { socket } from '@/lib/socket';
import { logout } from '@/lib/logout';
import { toast } from 'sonner';
import { showSystemNotification } from '@/lib/toast-notification';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import ServerFlag from '@/components/ServerFlag';
import NotificationDropdownPanel from '@/components/NotificationDropdownPanel';
import { useNotificationsFeed } from '@/hooks/useNotificationsFeed';
import {
  CONTACT_SCROLL_STORAGE_KEY,
  scrollToContactSection,
} from '@/lib/smoothScroll';

const LANGUAGES_LIST: { code: Language; label: string; nativeName: string; flag: string; flagCode: string }[] = [
  { code: 'vi', label: 'Tiếng Việt', nativeName: 'Tiếng Việt', flag: '🇻🇳', flagCode: 'VN' },
  { code: 'kr', label: 'Hàn Quốc', nativeName: '한국어', flag: '🇰🇷', flagCode: 'KR' },
  { code: 'jp', label: 'Nhật Bản', nativeName: '日本語', flag: '🇯🇵', flagCode: 'JP' },
  { code: 'en', label: 'English', nativeName: 'English', flag: '🇺🇸', flagCode: 'NA' },
];

const DROPDOWN_MOTION = {
  initial: { opacity: 0, y: -8, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -6, scale: 0.96 },
  transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const },
};

// Cache deduplicate thông báo socket trên Navbar để tránh hiển thị 2 toast
const recentNavbarNotiIds = new Set<string>();

function LanguageIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.58 19.37L17.59 11.01C17.38 10.46 16.91 10.12 16.37 10.12C15.83 10.12 15.37 10.46 15.14 11.03L12.16 19.37C12.02 19.76 12.22 20.19 12.61 20.33C13 20.47 13.43 20.27 13.57 19.88L14.19 18.15H18.54L19.16 19.88C19.27 20.19 19.56 20.38 19.87 20.38C19.95 20.38 20.04 20.37 20.12 20.34C20.51 20.2 20.71 19.77 20.57 19.38L20.58 19.37ZM14.74 16.64L16.38 12.05L18.02 16.64H14.74ZM12.19 7.85C9.92999 11.42 7.89 13.58 5.41 15.02C5.29 15.09 5.16 15.12 5.04 15.12C4.78 15.12 4.53 14.99 4.39 14.75C4.18 14.39 4.3 13.93 4.66 13.73C6.75999 12.51 8.48 10.76 10.41 7.86H4.12C3.71 7.86 3.37 7.52 3.37 7.11C3.37 6.7 3.71 6.36 4.12 6.36H7.87V4.38C7.87 3.97 8.21 3.63 8.62 3.63C9.02999 3.63 9.37 3.97 9.37 4.38V6.36H13.12C13.53 6.36 13.87 6.7 13.87 7.11C13.87 7.52 13.53 7.86 13.12 7.86H12.18L12.19 7.85ZM12.23 15.12C12.1 15.12 11.97 15.09 11.85 15.02C11.2 14.64 10.57 14.22 9.97999 13.78C9.64999 13.53 9.58 13.06 9.83 12.73C10.08 12.4 10.55 12.33 10.88 12.58C11.42 12.99 12.01 13.37 12.61 13.72C12.97 13.93 13.09 14.39 12.88 14.75C12.74 14.99 12.49 15.12 12.23 15.12Z" />
    </svg>
  );
}

function LanguageDropdown({
  language,
  setLanguage,
  selectLanguageLabel,
  className = '',
}: {
  language: Language;
  setLanguage: (lang: Language) => void;
  selectLanguageLabel: string;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div ref={dropdownRef} className={`relative ${className}`} suppressHydrationWarning>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors group cursor-pointer flex items-center justify-center"
        aria-label={selectLanguageLabel}
        title={selectLanguageLabel}
      >
        <LanguageIcon className="w-5 h-5 text-zinc-400 group-hover:text-blue-400 transition-colors" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            {...DROPDOWN_MOTION}
            className="absolute right-0 mt-2 w-48 rounded-2xl border border-white/10 bg-zinc-900/95 backdrop-blur-xl shadow-2xl p-1.5 z-50 origin-top-right"
          >
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-white/5 mb-1">
              {selectLanguageLabel}
            </div>
            {LANGUAGES_LIST.map((lang) => {
              const isSelected = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  data-no-translate="true"
                  onClick={() => {
                    setLanguage(lang.code);
                    setIsOpen(false);
                  }}
                  className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600/15 text-blue-400 font-bold border border-blue-500/20'
                      : 'text-zinc-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ServerFlag code={lang.flagCode} size="sm" />
                    <div className="text-left">
                      <div className="leading-tight">{lang.nativeName}</div>
                      <div className="text-[10px] text-zinc-500 uppercase">{lang.code}</div>
                    </div>
                  </div>
                  {isSelected && <Check size={14} className="text-blue-400 stroke-[3]" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [financeV2Enabled, setFinanceV2Enabled] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isNotiOpen, setIsNotiOpen] = useState(false);
  const [showResignModal, setShowResignModal] = useState(false);
  const {
    notifications,
    unreadCount,
    totalCount,
    filterTab: notiFilterTab,
    hasMore: hasMoreNotifications,
    isLoadingInitial: isLoadingInitialNoti,
    isLoadingMore: isLoadingMoreNoti,
    isMarkingAllRead,
    fetchFirstPage: fetchNotificationsFirstPage,
    loadMore: loadMoreNotifications,
    handleFilterChange: handleNotiFilterChange,
    prependRealtimeNotification,
    handleMarkOneRead,
    handleMarkAllRead,
  } = useNotificationsFeed({
    onUnauthorized: () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    },
  });
  const notiRef = useRef<HTMLDivElement>(null);
  const mobileNotiRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { t, language, setLanguage } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch('/api/finance-v2/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && typeof data.v2Enabled === 'boolean') {
          setFinanceV2Enabled(data.v2Enabled);
        }
      })
      .catch(() => {});
  }, []);

  // Tự động đóng menu Thông báo / Tài khoản khi bấm ra ngoài, nhấn ESC hoặc chuyển trang
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      const inDesktopNoti = notiRef.current?.contains(target);
      const inMobileNoti = mobileNotiRef.current?.contains(target);
      if (!inDesktopNoti && !inMobileNoti) {
        setIsNotiOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsNotiOpen(false);
        setIsDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setIsNotiOpen(false);
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Khóa cuộn nền khi mở Mobile/Tablet Drawer
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileMenuOpen]);

  const fetchUserData = () => {
    const token = localStorage.getItem('token');
    if (token) {
      fetch('/api/wallet', { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          if (res.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
            return null;
          }
          return res.json();
        })
        .then(data => {
          if (data && data.balance !== undefined) {
            const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
            const updatedUser = {
              ...currentUser,
              wallet_balance: data.balance,
              pending_balance: data.pending,
              role: data.role || currentUser.role // Cập nhật Role mới nhất từ server
            };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
            // Bắn sự kiện để Sidebar cập nhật lại menu ngay lập tức
            window.dispatchEvent(new Event('user-updated'));
          }
        }).catch(() => { });
    }
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    let cleanupSocket: (() => void) | null = null;

    if (userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);

        // --- SOCKET INTEGRATION FOR NAVBAR ---
        if (!socket.connected) socket.connect();

        const joinRoom = () => {
          if (parsedUser._id) socket.emit('join_user_room', parsedUser._id);
        };
        joinRoom();
        socket.on('connect', joinRoom);

        // 1. Wallet Update
        const handleWalletUpdate = (data: { balance: number }) => {
          const newBalance = data.balance;
          setUser((prev: any) => ({ ...prev, wallet_balance: newBalance }));

          // Sync localStorage
          const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
          currentUser.wallet_balance = newBalance;
          localStorage.setItem('user', JSON.stringify(currentUser));
        };

        // 2. Notification Update with system-wide styling & deduplication
        const handleNotification = (data: any) => {
          showSystemNotification(data);
          prependRealtimeNotification(data);
        };

        socket.on('wallet_update', handleWalletUpdate);
        socket.on('notification', handleNotification);

        // Fetch first page of notifications (lazy-load older pages on scroll)
        if (token) {
          fetchNotificationsFirstPage({ reset: true, silent: true });
        }

        // Fetch fresh balance on mount to fix 0đ issue
        fetchUserData();

        cleanupSocket = () => {
          socket.off('connect', joinRoom);
          socket.off('wallet_update', handleWalletUpdate);
          socket.off('notification', handleNotification);
        };
      } catch (e) {
        console.error("Failed to parse user data", e);
      }
    }

    // Listen for balance updates from other components
    const handleUserUpdate = () => {
      try {
        const updated = localStorage.getItem('user');
        if (updated) setUser(JSON.parse(updated));
      } catch {
        // Bỏ qua nếu localStorage bị chặn hoặc JSON không hợp lệ
      }
    };

    window.addEventListener('user-updated', handleUserUpdate);
    window.addEventListener('focus', fetchUserData); // Auto refresh khi quay lại tab

    return () => {
      if (cleanupSocket) cleanupSocket();
      window.removeEventListener('user-updated', handleUserUpdate);
      window.removeEventListener('focus', fetchUserData);
    };
  }, []);

  const handleToggleNoti = () => {
    const nextOpen = !isNotiOpen;
    setIsNotiOpen(nextOpen);
    if (nextOpen) {
      setIsDropdownOpen(false);
      setIsMobileMenuOpen(false);
      fetchNotificationsFirstPage({ silent: true });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // const handleLogout = () => {
  //   localStorage.removeItem('token');
  //   localStorage.removeItem('user');
  //   setUser(null);
  //   router.push('/');
  // };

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

  const toggleAvailability = async () => {
    if (!user || user.role !== 'BOOSTER') return;

    // Default to true if undefined
    const currentStatus = user.booster_info?.isReady ?? true;
    const newStatus = !currentStatus;

    // Optimistic update
    const updatedUser = { ...user, booster_info: { ...user.booster_info, isReady: newStatus } };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));

    try {
      await apiFetch('/boosters/availability', {
        method: 'PATCH',
        body: JSON.stringify({ isReady: newStatus })
      });
      toast.success(newStatus ? 'Đã bật trạng thái Sẵn sàng nhận đơn' : 'Đã chuyển sang trạng thái Tạm nghỉ');
    } catch (e) {
      toast.error('Lỗi cập nhật trạng thái');
    }
  };

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleScrollToContact = () => {
    const wasDrawerOpen = isMobileMenuOpen;
    setIsNotiOpen(false);
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false);

    if (wasDrawerOpen && typeof document !== 'undefined') {
      // Mở khóa scroll ngay lập tức trên iOS Safari / Mobile trước khi bắt đầu animation cuộn
      document.body.style.overflow = '';
    }

    const hasFooterOnPage =
      typeof document !== 'undefined' &&
      Boolean(document.getElementById('contact-footer'));

    if (hasFooterOnPage) {
      if (wasDrawerOpen) {
        // Chờ 1 nhịp ngắn để drawer bắt đầu rút và iOS mở khóa scroll mượt mà
        window.setTimeout(() => {
          scrollToContactSection();
        }, 70);
      } else {
        scrollToContactSection();
      }
      return;
    }

    // Nếu đang ở trang khác (không có EsportsFooter), điều hướng về trang chủ rồi tự cuộn mượt (< 1s)
    try {
      sessionStorage.setItem(CONTACT_SCROLL_STORAGE_KEY, 'contact-footer');
    } catch {
      // Fallback sang hash nếu trình duyệt chặn sessionStorage
      router.push('/#contact-footer');
      return;
    }
    router.push('/');
  };

  const dashboardHref = user?.role === 'ADMIN'
    ? '/admin/dashboard'
    : user?.role === 'BOOSTER'
      ? '/booster/dashboard'
      : '/dashboard';

  const NavLink = ({
    href,
    label
  }: {
    href: string;
    label: string;
  }) => (
    <Link
      href={href}
      suppressHydrationWarning
      className={`relative group transition whitespace-nowrap shrink-0 ${pathname === href
        ? 'text-white'
        : 'text-zinc-400 hover:text-white'
        }`}
    >
      <span>
        {label}
        <span
          className={`absolute left-0 -bottom-1 h-[2px] bg-blue-500 transition-all ${pathname === href ? 'w-full' : 'w-0 group-hover:w-full'
            }`}
        />
      </span>
    </Link>
  );

  return (
    <>
      <header
        suppressHydrationWarning
        className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-xl transition-all duration-300 h-16 ${isScrolled || isMobileMenuOpen
          ? 'bg-zinc-650/95 shadow-lg'
          : 'bg-zinc-650/80'
          }`}
      >
        {/* Gradient Border */}
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" suppressHydrationWarning />

        <div className="container mx-auto flex h-full items-center justify-between gap-4 px-3 sm:px-6" suppressHydrationWarning>
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0" suppressHydrationWarning>
            <div className="relative h-8 w-8 overflow-hidden group-hover:ring-blue-500/50 transition" suppressHydrationWarning>
              <Image src="/logo.png" alt="Logo" fill sizes="32px" className="object-cover" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-white">
              LEO<span className="text-blue-500">RANK</span>
            </span>
          </Link>

          {/* Desktop Center Nav Links */}
          <nav className="hidden xl:flex flex-1 items-center justify-center gap-4 2xl:gap-7 px-4 text-[13px] font-medium" suppressHydrationWarning>
            <NavLink href="/services" label={t('services')} />
            <NavLink href="/boosters" label={t('boosters')} />
            <NavLink href="/vip" label={t('vipMember')} />
            <NavLink href="/blogs" label={t('blog')} />
            <NavLink href="/tft/comps" label="Meta ĐTCL" />
            <Link
              href="/download"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 hover:bg-cyan-500/20 hover:text-cyan-200 text-xs font-bold transition whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Tải App</span>
            </Link>
            {user?.role === 'BOOSTER' && (
              <NavLink href="/booster/jobs" label={t('jobMarket')} />
            )}
            {user?.role === 'CUSTOMER' && (
              <Link href="/boosters/apply" className="text-yellow-500 hover:text-yellow-400 transition whitespace-nowrap shrink-0">
                {t('becomeBooster')}
              </Link>
            )}
          </nav>

          {/* Desktop Right Tools & Actions (Language, Bell, User) */}
          <div className="hidden xl:flex items-center gap-2 shrink-0" suppressHydrationWarning>
            <div className="h-5 w-px bg-white/10 mr-1" suppressHydrationWarning />
            <div className="flex items-center gap-1.5" suppressHydrationWarning>
              <LanguageDropdown
                language={language}
                setLanguage={setLanguage}
                selectLanguageLabel={t('selectLanguage')}
              />

              {/* Notification Bell */}
              {user && (
                <div ref={notiRef} className="relative">
                  <button
                    type="button"
                    onClick={handleToggleNoti}
                    className="relative p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label={t('notifications')}
                    aria-expanded={isNotiOpen}
                  >
                    <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'text-white' : ''}`} />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-[10px] font-black text-white flex items-center justify-center ring-2 ring-zinc-950 shadow-md shadow-red-500/40 animate-pulse">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {isNotiOpen && (
                      <NotificationDropdownPanel
                        notifications={notifications}
                        unreadCount={unreadCount}
                        totalCount={totalCount}
                        filterTab={notiFilterTab}
                        onFilterChange={handleNotiFilterChange}
                        hasMore={hasMoreNotifications}
                        isLoadingInitial={isLoadingInitialNoti}
                        isLoadingMore={isLoadingMoreNoti}
                        onLoadMore={loadMoreNotifications}
                        onClose={() => setIsNotiOpen(false)}
                        onMarkOneRead={handleMarkOneRead}
                        onMarkAllRead={handleMarkAllRead}
                        isMarkingAll={isMarkingAllRead}
                      />
                    )}
                  </AnimatePresence>
                </div>
              )}

              {user ? (
                <div ref={userMenuRef} className="relative ml-1" suppressHydrationWarning>
                  <button
                    type="button"
                    onClick={() => {
                      const nextOpen = !isDropdownOpen;
                      setIsDropdownOpen(nextOpen);
                      if (nextOpen) setIsNotiOpen(false);
                    }}
                    aria-expanded={isDropdownOpen}
                    className="flex items-center gap-2.5 rounded-full border border-white/10 bg-zinc-900 px-2.5 py-1 hover:border-blue-500/40 transition cursor-pointer"
                  >
                    <div className="relative h-7 w-7 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600 p-[1px] shrink-0">
                      <div className="h-full w-full bg-zinc-950 rounded-full flex items-center justify-center overflow-hidden">
                        <img
                          src={user.profile?.avatar || '/default-avatar.png'}
                          alt="Avatar"
                          referrerPolicy="no-referrer"
                          className="rounded-full h-7 w-7 object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/default-avatar.png';
                          }}
                        />
                      </div>
                    </div>

                    <div className="text-left min-w-0">
                      <div className="text-xs font-semibold text-white flex items-center gap-1">
                        <span className="max-w-[115px] truncate">{user.username}</span>
                        <UserBadge
                          role={user.role}
                          vipTier={user.vip_info?.package_type || user.vip_tier}
                          totalSpent={user.total_spent || (user.total_points_earned ? user.total_points_earned * 1000 : 0)}
                          size="sm"
                        />
                      </div>
                      {(!financeV2Enabled || Number(user.wallet_balance || 0) > 0) && (
                        <div className="text-[11px] font-medium text-emerald-400">
                          {user.wallet_balance?.toLocaleString('vi-VN')}đ
                        </div>
                      )}
                    </div>

                    <ChevronDown
                      className={`h-4 w-4 text-zinc-500 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''
                        }`}
                    />
                  </button>

                  {/* Dropdown */}
                  <AnimatePresence>
                    {isDropdownOpen && (
                      <motion.div
                        {...DROPDOWN_MOTION}
                        suppressHydrationWarning
                        className="absolute right-0 mt-3 w-64 rounded-xl border border-white/10 bg-zinc-900/95 backdrop-blur-xl shadow-2xl z-50 origin-top-right overflow-hidden"
                      >
                        <div className="p-3 border-b border-white/10 bg-white/[0.02]">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-sm font-bold text-white truncate">{user.username}</span>
                            <UserBadge
                              role={user.role}
                              vipTier={user.vip_info?.package_type || user.vip_tier}
                              totalSpent={user.total_spent || (user.total_points_earned ? user.total_points_earned * 1000 : 0)}
                              size="sm"
                            />
                          </div>
                          <p className="text-xs text-zinc-400 truncate">{user.email}</p>
                        </div>
                        <div className="p-2 space-y-1 text-sm">
                          <Link
                            href={dashboardHref}
                            onClick={() => setIsDropdownOpen(false)}
                            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                          >
                            <LayoutDashboard className="h-4 w-4" />
                            {t('dashboard')}
                          </Link>

                          <Link
                            href="/wallet"
                            onClick={() => setIsDropdownOpen(false)}
                            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                          >
                            <Wallet className="h-4 w-4" />
                            {t('wallet')}
                          </Link>

                          <Link
                            href="/vip"
                            onClick={() => setIsDropdownOpen(false)}
                            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-emerald-400 font-semibold transition-colors"
                          >
                            <Crown className="h-4 w-4 text-emerald-400" />
                            {t('vipPass')}
                          </Link>

                          {user.role === 'CUSTOMER' && (
                            <>
                              <Link
                                href="/orders"
                                onClick={() => setIsDropdownOpen(false)}
                                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                              >
                                <FileText className="h-4 w-4" />
                                {t('orders')}
                              </Link>
                              <Link
                                href="/favorites"
                                onClick={() => setIsDropdownOpen(false)}
                                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                              >
                                <Heart className="h-4 w-4" />
                                {t('favorites')}
                              </Link>
                            </>
                          )}

                          {user.role === 'BOOSTER' && (
                            <>
                              <Link
                                href="/booster/jobs"
                                onClick={() => setIsDropdownOpen(false)}
                                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                              >
                                <Briefcase className="h-4 w-4" />
                                {t('jobMarket')}
                              </Link>
                              <Link
                                href="/booster/my-orders"
                                onClick={() => setIsDropdownOpen(false)}
                                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                              >
                                <ListTodo className="h-4 w-4" />
                                {t('myActiveJobs')}
                              </Link>
                              <button
                                onClick={() => { toggleAvailability(); setIsDropdownOpen(false); }}
                                className={`flex w-full items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors ${(user.booster_info?.isReady ?? true) ? 'text-green-400' : 'text-zinc-500'
                                  }`}
                              >
                                <Power className="h-4 w-4" />
                                {(user.booster_info?.isReady ?? true) ? 'Đang Sẵn Sàng' : 'Đang Tạm Nghỉ'}
                              </button>
                              <button
                                onClick={() => { setShowResignModal(true); setIsDropdownOpen(false); }}
                                className="flex w-full items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-red-400 transition-colors"
                              >
                                <DoorOpen className="h-4 w-4" /> Gỡ Quyền Booster
                              </button>
                            </>
                          )}

                          {/* Admin Link - Chỉ hiện khi role là ADMIN */}
                          {user.role === 'ADMIN' && (
                            <Link
                              href="/admin/boosters"
                              onClick={() => setIsDropdownOpen(false)}
                              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-yellow-500 transition-colors"
                            >
                              <ShieldAlert className="h-4 w-4" />
                              Duyệt Đơn Booster
                            </Link>
                          )}

                          <div className="border-t border-white/10 my-1" />

                          <button
                            onClick={() => { setIsDropdownOpen(false); logout(); }}
                            className="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            <LogOut className="h-4 w-4" />
                            {t('logout')}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-3 ml-2" suppressHydrationWarning>
                  <Link
                    href="/login"
                    suppressHydrationWarning
                    className="text-zinc-400 hover:text-white transition text-sm font-medium"
                  >
                    {t('login')}
                  </Link>

                  <Link
                    href="/dashboard"
                    suppressHydrationWarning
                    className="rounded-lg bg-blue-600 px-5 py-2 text-white font-semibold shadow-lg shadow-blue-500/20 hover:bg-blue-500 transition text-sm"
                  >
                    {t('rentNow')}
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile & Tablet Quick Services CTA + Notification Bell + Avatar + Hamburger Button */}
          <div className="flex xl:hidden items-center gap-1 sm:gap-1.5 shrink-0" suppressHydrationWarning>
            <Link
              href="/services"
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 transition-colors border ${
                pathname?.startsWith('/services')
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-white/5 text-zinc-200 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>{t('services')}</span>
            </Link>

            {user && (
              <>
                {/* Mobile (< md): Bấm icon Bell chuyển thẳng tới trang /notifications riêng có nút Back */}
                <Link
                  href="/notifications"
                  className="md:hidden relative p-1.5 sm:p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  aria-label={t('notifications')}
                >
                  <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'text-white' : ''}`} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-[9px] font-black text-white flex items-center justify-center ring-2 ring-zinc-950 animate-pulse">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                {/* Tablet (md -> xl): Giữ dropdown panel gọn gàng */}
                <div ref={mobileNotiRef} className="hidden md:block relative">
                  <button
                    type="button"
                    onClick={handleToggleNoti}
                    className="relative p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label={t('notifications')}
                    aria-expanded={isNotiOpen}
                  >
                    <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'text-white' : ''}`} />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-[9px] font-black text-white flex items-center justify-center ring-2 ring-zinc-950 animate-pulse">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {isNotiOpen && (
                      <NotificationDropdownPanel
                        notifications={notifications}
                        unreadCount={unreadCount}
                        totalCount={totalCount}
                        filterTab={notiFilterTab}
                        onFilterChange={handleNotiFilterChange}
                        hasMore={hasMoreNotifications}
                        isLoadingInitial={isLoadingInitialNoti}
                        isLoadingMore={isLoadingMoreNoti}
                        onLoadMore={loadMoreNotifications}
                        onClose={() => setIsNotiOpen(false)}
                        onMarkOneRead={handleMarkOneRead}
                        onMarkAllRead={handleMarkAllRead}
                        isMarkingAll={isMarkingAllRead}
                        positionClassName="fixed left-auto right-4 sm:right-6 top-[4.5rem] w-[min(440px,calc(100vw-1.5rem))] z-[60]"
                        maxHeightClassName="max-h-[min(600px,calc(100dvh-5.75rem))]"
                      />
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}

            {user && (
              <Link href="/profile" className="flex items-center p-0.5 sm:p-1 rounded-full hover:bg-white/10 transition shrink-0">
                <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-full overflow-hidden border border-white/20 bg-zinc-800 flex items-center justify-center">
                  {user.profile?.avatar ? (
                    <img src={user.profile.avatar} alt="Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-[11px] sm:text-xs font-bold text-white">
                      {user.username.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
              </Link>
            )}

            <button
              type="button"
              suppressHydrationWarning
              onClick={() => {
                setIsNotiOpen(false);
                setIsMobileMenuOpen(!isMobileMenuOpen);
              }}
              className="p-1.5 sm:p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label="Menu"
              aria-expanded={isMobileMenuOpen}
            >
              <AnimatePresence mode="wait" initial={false}>
                {isMobileMenuOpen ? (
                  <motion.span
                    key="close-icon"
                    initial={{ rotate: -90, opacity: 0, scale: 0.8 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 90, opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="block"
                  >
                    <X className="h-6 w-6" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="menu-icon"
                    initial={{ rotate: 90, opacity: 0, scale: 0.8 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -90, opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="block"
                  >
                    <Menu className="h-6 w-6" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Menu Overlay + Slide-out Drawer (có đủ animation vào & hậu animation khi đóng) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              key="mobile-menu-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              suppressHydrationWarning
              className="fixed inset-0 z-[55] bg-black/65 backdrop-blur-sm xl:hidden"
              onClick={closeMobileMenu}
            />

            <motion.div
              key="mobile-menu-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Menu điều hướng"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              suppressHydrationWarning
              className="fixed inset-y-0 right-0 z-[60] flex flex-col w-[82%] max-w-xs sm:max-w-sm border-l border-white/10 bg-zinc-900/95 backdrop-blur-xl shadow-2xl xl:hidden will-change-transform"
            >
              <div className="flex items-center justify-between border-b border-white/10 p-4 shrink-0" suppressHydrationWarning>
                <div className="relative h-10 w-10" suppressHydrationWarning>
                  <Image src="/logo.png" alt="Logo" fill className="object-contain" />
                </div>
                <span className="text-2xl font-bold text-white tracking-tighter">LEO<span className="text-blue-500">RANK</span></span>
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  aria-label="Đóng menu"
                  className="rounded-xl p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto custom-dark-scrollbar p-5 sm:p-6 text-base font-medium space-y-6 pb-12" suppressHydrationWarning>
                {user ? (
                  <div className="space-y-6">
                    {/* User Info */}
                    <div className="flex items-center gap-3.5 border-b border-white/10 pb-5">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-purple-600 p-0.5">
                        <div className="h-full w-full rounded-full bg-zinc-900 flex items-center justify-center">
                          {user.profile?.avatar ? (
                            <img src={user.profile.avatar} alt="Avatar" className="rounded-full h-12 w-12 object-cover" />
                          ) : (
                            <User className="h-6 w-6 text-white" />
                          )}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-base font-bold text-white leading-tight flex items-center gap-1.5 min-w-0">
                          <span className="truncate">{user.username}</span>
                          <span className="shrink-0">
                            <UserBadge
                              role={user.role}
                              vipTier={user.vip_info?.package_type || user.vip_tier}
                              totalSpent={user.total_spent || (user.total_points_earned ? user.total_points_earned * 1000 : 0)}
                              size="xs"
                            />
                          </span>
                        </div>
                        {(!financeV2Enabled || Number(user.wallet_balance || 0) > 0) && (
                          <div className="text-sm font-medium text-emerald-400 mt-0.5">
                            {user.wallet_balance?.toLocaleString('vi-VN')} đ
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Navigation Links */}
                    <div className="space-y-1.5">
                      {/* Khám phá chung (đồng bộ với Desktop Navbar) */}
                      <Link
                        href="/services"
                        onClick={closeMobileMenu}
                        className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl transition-colors text-sm font-bold ${
                          pathname?.startsWith('/services')
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            : 'bg-white/[0.04] hover:bg-white/10 text-white border border-white/5'
                        }`}
                      >
                        <Gamepad2 className="h-4 w-4 text-cyan-400 shrink-0" />
                        <span>{t('services')}</span>
                      </Link>
                      <Link href="/boosters" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Users className="h-4 w-4 text-zinc-400 shrink-0" />{t('boosters')}</Link>
                      <Link href="/blogs" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Newspaper className="h-4 w-4 text-zinc-400 shrink-0" />{t('blog')}</Link>
                      <Link href="/tft/comps" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><LayoutGrid className="h-4 w-4 text-amber-400 shrink-0" />Meta ĐTCL</Link>

                      <div className="my-2 border-t border-white/10" />

                      {/* Common Links */}
                      <Link href={dashboardHref} onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><LayoutDashboard className="h-4 w-4 text-zinc-400 shrink-0" />{t('dashboard')}</Link>

                      {/* Customer Links */}
                      {user.role === 'CUSTOMER' && (
                        <>
                          <Link href="/orders" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><FileText className="h-4 w-4 text-zinc-400" />{t('orders')}</Link>
                          <Link href="/wallet" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Wallet className="h-4 w-4 text-zinc-400" />{t('wallet')}</Link>
                          <Link href="/vip" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-bold text-emerald-400"><Crown className="h-4 w-4 text-emerald-400" />{t('vipMember')}</Link>
                          <Link href="/favorites" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Heart className="h-4 w-4 text-zinc-400" />{t('favorites')}</Link>
                          <Link href="/boosters/apply" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-semibold text-yellow-500"><Trophy className="h-4 w-4 text-yellow-500" />{t('becomeBooster')}</Link>
                        </>
                      )}

                      {/* Booster Links */}
                      {user.role === 'BOOSTER' && (
                        <>
                          <Link href="/booster/jobs" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Briefcase className="h-4 w-4 text-zinc-400" />{t('jobMarket')}</Link>
                          <Link href="/booster/my-orders" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><ListTodo className="h-4 w-4 text-zinc-400" />{t('myActiveJobs')}</Link>
                          <Link href="/booster/services" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Zap className="h-4 w-4 text-zinc-400" />{t('manageServices')}</Link>
                          <Link href="/wallet" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Wallet className="h-4 w-4 text-zinc-400" />{t('wallet')}</Link>
                          <button
                            onClick={() => { toggleAvailability(); closeMobileMenu(); }}
                            className={`flex w-full items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium ${(user.booster_info?.isReady ?? true) ? 'text-green-400' : 'text-zinc-500'}`}
                          >
                            <Power className="h-4 w-4" />
                            {(user.booster_info?.isReady ?? true) ? 'Đang Sẵn Sàng' : 'Đang Tạm Nghỉ'}
                          </button>
                          <button onClick={() => { setShowResignModal(true); closeMobileMenu(); }} className="flex w-full items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium text-red-400"><DoorOpen className="h-4 w-4" /> Gỡ Quyền Booster</button>
                        </>
                      )}

                      {/* Admin Links */}
                      {user.role === 'ADMIN' && (
                        <>
                          <Link href="/admin/boosters" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-semibold text-yellow-500"><ShieldAlert className="h-4 w-4" />{t('manageBoosters')}</Link>
                          <Link href="/admin/users" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Users className="h-4 w-4 text-zinc-400" />{t('manageCustomers')}</Link>
                          <Link href="/admin/orders" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><FileText className="h-4 w-4 text-zinc-400" />{t('manageOrders')}</Link>
                          <Link href="/admin/blogs" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Newspaper className="h-4 w-4 text-zinc-400" />{t('manageBlogs')}</Link>
                          <Link href="/admin/marketing" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-semibold text-cyan-400"><Clapperboard className="h-4 w-4 text-cyan-400" />Video Studio &amp; Auto-Post</Link>
                          <Link href="/admin/settings" onClick={closeMobileMenu} className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium"><Settings className="h-4 w-4 text-zinc-400" />{t('systemSettings')}</Link>
                        </>
                      )}

                      {/* Nút Tải App (chung cho mọi vai trò trên Mobile/iOS/Tablet) */}
                      <div className="pt-2 mt-2 border-t border-white/10 space-y-1.5">
                        <Link
                          href="/download"
                          onClick={closeMobileMenu}
                          className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/15 transition-colors text-sm font-semibold text-cyan-300"
                        >
                          <Download className="h-4 w-4 text-cyan-400 shrink-0" />
                          <span>Tải App</span>
                        </Link>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-5 border-t border-white/10 space-y-2.5" suppressHydrationWarning>
                      <Link href="/services" onClick={closeMobileMenu} className="block w-full text-center rounded-xl bg-blue-600 hover:bg-blue-500 transition-colors px-5 py-2.5 text-white font-bold text-sm shadow-md shadow-blue-600/25">{t('rentNow')}</Link>
                      <Link href="/wallet" onClick={closeMobileMenu} className="block w-full text-center rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 transition-colors px-5 py-2.5 text-emerald-400 font-bold text-sm">{t('depositNow')}</Link>
                      <button onClick={() => { logout(); closeMobileMenu(); }} className="flex w-full items-center justify-center gap-2.5 rounded-xl py-2.5 text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer text-sm font-semibold">
                        <LogOut className="h-4 w-4" /> {t('logout')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6" suppressHydrationWarning>
                    <div className="space-y-1.5" suppressHydrationWarning>
                      <Link href="/services" onClick={closeMobileMenu} suppressHydrationWarning className="block px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium">{t('services')}</Link>
                      <Link href="/boosters" onClick={closeMobileMenu} suppressHydrationWarning className="block px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium">{t('boosters')}</Link>
                      <Link href="/vip" onClick={closeMobileMenu} suppressHydrationWarning className="block px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-bold text-emerald-400">{t('vipMember')}</Link>
                      <Link href="/blogs" onClick={closeMobileMenu} suppressHydrationWarning className="block px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium">{t('blog')}</Link>
                      <Link href="/tft/comps" onClick={closeMobileMenu} suppressHydrationWarning className="block px-3.5 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-semibold text-amber-300">Meta ĐTCL</Link>
                      <Link
                        href="/download"
                        onClick={closeMobileMenu}
                        suppressHydrationWarning
                        className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/15 transition-colors text-sm font-semibold text-cyan-300"
                      >
                        <Download className="h-4 w-4 text-cyan-400 shrink-0" />
                        <span>Tải App</span>
                      </Link>
                    </div>

                    <div className="pt-5 border-t border-white/10 space-y-2.5" suppressHydrationWarning>
                      <div className="flex gap-2.5" suppressHydrationWarning>
                        <Link href="/login" onClick={closeMobileMenu} suppressHydrationWarning className="flex-1 text-center rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-zinc-700">{t('login')}</Link>
                        <Link href="/register" onClick={closeMobileMenu} suppressHydrationWarning className="flex-1 text-center rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-zinc-700">{t('registerNow')}</Link>
                      </div>
                      <Link href="/dashboard" onClick={closeMobileMenu} suppressHydrationWarning className="block text-center rounded-xl bg-blue-600 hover:bg-blue-500 transition-colors px-5 py-2.5 text-white font-bold text-sm shadow-md shadow-blue-600/25">{t('rentNow')}</Link>
                    </div>
                  </div>
                )}

                {/* Khối chọn ngôn ngữ hiển thị (Luôn xếp tự nhiên ở cuối danh sách, có khoảng cách rõ ràng) */}
                <div className="pt-6 border-t border-white/10 flex flex-col items-center justify-center gap-2" suppressHydrationWarning>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                    <LanguageIcon className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{t('displayLanguage')}</span>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-2xl bg-zinc-950/80 border border-zinc-800">
                    {LANGUAGES_LIST.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        data-no-translate="true"
                        onClick={() => setLanguage(lang.code)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          language === lang.code
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <ServerFlag code={lang.flagCode} size="sm" className="w-4 h-4" />
                        <span className="uppercase text-[11px]">{lang.code}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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
    </>
  );
}