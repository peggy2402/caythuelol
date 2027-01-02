// src/app/(dashboard)/orders/[id]/page.tsx
'use client';
import BarLoader from '@/components/ui/BarLoader';

import { useState, useEffect, use, useMemo } from 'react';
import Link from 'next/link';
import { socket } from '@/lib/socket';
import {
  Loader2,
  Clock,
  ArrowLeft,
  ShieldAlert,
  Home,
  PackageX,
  LogIn,
  AlertTriangle,
  Pencil,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import ChatWindow from '@/components/chat/ChatWindow';
import SettlementModal from '@/components/orders/SettlementModal';
import RatingModal from '@/components/orders/RatingModal';
import ServerSelectModal from '@/components/ServerSelectModal';
import { getOrderStatusInfo } from '@/lib/orderStatus';
import { formatRankDisplayVi, getLolQueueName } from '@/lib/riotRanks';
import { sanitizeLookupErrorMessage } from '@/lib/api';

// Extracted Sub-components and Helpers
import {
  getGameMeta,
  formatServiceName,
  sanitizeMatchDetailClient,
  formatBoosterServiceLabel,
  isApiVerifiedGame,
} from './components/orderHelpers';
import CancelOrderModal from './components/CancelOrderModal';
import EditAccountModal from './components/EditAccountModal';
import StatusConfirmModal from './components/StatusConfirmModal';
import DeleteMatchModal from './components/DeleteMatchModal';
import BatchMatchModal from './components/BatchMatchModal';
import DisputeModal from './components/DisputeModal';
import MatchFormModal from './components/MatchFormModal';
import MatchDetailModal from './components/MatchDetailModal';
import OrderDisputeBanner from './components/OrderDisputeBanner';
import OrderBoosterCard from './components/OrderBoosterCard';
import OrderAccountCard from './components/OrderAccountCard';
import OrderServiceCard from './components/OrderServiceCard';
import EditQuoteDetailsModal from './components/EditQuoteDetailsModal';
import OrderPaymentCard from './components/OrderPaymentCard';
import OrderMatchHistoryList from './components/OrderMatchHistoryList';
import { OrderGameProgressCard } from './components/OrderGameProgressCard';
import RankMismatchCard from '@/components/orders/RankMismatchCard';
import ReportRankMismatchModal from '@/components/orders/ReportRankMismatchModal';
import OrderSettlementBanner from './components/OrderSettlementBanner';
import DepositModal from '@/components/dashboard/DepositModal';
import OrderDirectCheckoutModal from '@/components/finance/OrderDirectCheckoutModal';
import ConfirmModal from '@/components/ui/confirm-modal';
import TransferOrderModal from '@/components/orders/TransferOrderModal';
import GameLogo from '@/components/GameLogo';

function OrderStatusBadge({
  status,
  hasBooster,
  awaitingRemainingPayment = false,
  serviceType,
}: {
  status: string;
  hasBooster: boolean;
  awaitingRemainingPayment?: boolean;
  serviceType?: string;
}) {
  if (awaitingRemainingPayment) {
    return (
      <span className="px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-bold uppercase border tracking-wider inline-flex items-center gap-1.5 bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-sm shadow-amber-500/10 whitespace-nowrap shrink-0">
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
        Chờ thanh toán nốt
      </span>
    );
  }

  const statusInfo = getOrderStatusInfo(status, hasBooster, serviceType);

  if (status === 'PAID') {
    return (
      <span className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-bold uppercase border tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${statusInfo.style}`}>
        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400 shrink-0" />
        {statusInfo.label}
      </span>
    );
  }

  if (status === 'IN_PROGRESS' || status === 'IN_PROCESS') {
    return (
      <span className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-bold uppercase border tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${statusInfo.style}`}>
        <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping shrink-0" />
        {statusInfo.label}
      </span>
    );
  }

  return (
    <span className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-bold uppercase border tracking-wider whitespace-nowrap shrink-0 ${statusInfo.style}`}>
      {statusInfo.label}
    </span>
  );
}

export default function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [order, setOrder] = useState<any>(null);
  const [boosterProfile, setBoosterProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [dDragonVersion, setDDragonVersion] = useState('16.5.1'); // Phiên bản dự phòng
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositMissingAmount, setDepositMissingAmount] = useState<number>(0);
  const [financeV2Enabled, setFinanceV2Enabled] = useState(false);
  const [isDirectPaymentModalOpen, setIsDirectPaymentModalOpen] = useState(false);
  const [isRejectQuoteModalOpen, setIsRejectQuoteModalOpen] = useState(false);
  const [isRejectingQuote, setIsRejectingQuote] = useState(false);
  const [isWithdrawQuoteModalOpen, setIsWithdrawQuoteModalOpen] = useState(false);
  const [isWithdrawingQuote, setIsWithdrawingQuote] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const handleWithdrawQuote = async () => {
    if (!order?._id || isWithdrawingQuote) return;
    setIsWithdrawingQuote(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`/api/boosters/jobs/${order._id}/withdraw-quote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Không thể thu hồi báo giá');
        return;
      }
      toast.success(data.message || 'Đã thu hồi báo giá thành công!');
      setIsWithdrawQuoteModalOpen(false);
      window.location.href = '/booster/jobs';
    } catch {
      toast.error('Lỗi kết nối khi thu hồi báo giá');
    } finally {
      setIsWithdrawingQuote(false);
    }
  };

  const handleRejectQuote = async () => {
    if (!order?._id || isRejectingQuote) return;
    setIsRejectingQuote(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`/api/orders/${order._id}/reject-quote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Không thể từ chối báo giá');
        return;
      }
      toast.success('Đã từ chối báo giá. Bạn có thể đặt lại đơn mới!');
      setIsRejectQuoteModalOpen(false);
      window.location.href = '/services/aov/top-tuong';
    } catch {
      toast.error('Lỗi kết nối khi từ chối báo giá');
    } finally {
      setIsRejectingQuote(false);
    }
  };

  useEffect(() => {
    fetch('/api/finance-v2/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.enabled === 'boolean') setFinanceV2Enabled(d.enabled);
      })
      .catch(() => {});
  }, []);

  // Countdown Timer cho thời hạn Khiếu nại 24h (chỉ chạy khi đơn đã COMPLETED và còn trong cửa sổ 24h)
  const [currentTime, setCurrentTime] = useState<number>(() => Date.now());
  const isOrderCompleted = order?.status === 'COMPLETED';
  useEffect(() => {
    if (!isOrderCompleted) return;
    const completedLog = Array.isArray(order?.timeline)
      ? [...order.timeline].reverse().find((t: any) => t.status === 'COMPLETED')
      : null;
    const completedMs = new Date(
      order?.completedAt || completedLog?.timestamp || order?.updatedAt || Date.now()
    ).getTime();
    const deadlineMs = completedMs + 24 * 60 * 60 * 1000;
    const nowInit = Date.now();
    setCurrentTime(nowInit);
    if (nowInit >= deadlineMs) return;

    const timer = setInterval(() => {
      const now = Date.now();
      setCurrentTime(now);
      if (now >= deadlineMs) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isOrderCompleted, order?.completedAt, order?.updatedAt, order?.timeline]);

  const formatDisputeCountdown = (ms: number) => {
    if (ms <= 0) return 'Đã hết hạn khiếu nại';
    const totalSecs = Math.floor(ms / 1000);
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    if (h > 0) {
      return `Còn ${h} giờ ${m} phút`;
    }
    if (m > 0) {
      return `Còn ${m} phút ${s} giây`;
    }
    return `Còn ${s} giây`;
  };

  // UI States
  const [activeTab, setActiveTab] = useState<'INFO' | 'PROGRESS'>('INFO');
  const [highlightAccountCard, setHighlightAccountCard] = useState(false);

  const handleJumpToAccountCard = () => {
    setActiveTab('INFO');
    setHighlightAccountCard(true);
    setTimeout(() => {
      const el = document.getElementById('order-account-card');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
    setTimeout(() => {
      setHighlightAccountCard(false);
    }, 4500);
  };

  // State đóng/mở từng game trong thẻ "Hồ sơ Game & Dịch vụ cung cấp"
  const [collapsedGames, setCollapsedGames] = useState<Record<string, boolean>>({});
  const toggleGameCollapse = (gameCode: string) => {
    setCollapsedGames((prev) => ({
      ...prev,
      [gameCode]: !prev[gameCode],
    }));
  };

  // Tổng hợp danh sách Game và Dịch vụ cung cấp tương ứng của Booster
  const boosterGamesWithServices = useMemo(() => {
    if (!order?.boosterId && !boosterProfile) return [];

    const profileGames = Array.isArray(boosterProfile?.games) ? boosterProfile.games : [];
    const selectedGames = Array.isArray(order?.boosterId?.booster_info?.service_settings?.selectedGames)
      ? order.boosterId.booster_info.service_settings.selectedGames
      : [];
    const customServices = Array.isArray(order?.boosterId?.booster_info?.service_settings?.customServices)
      ? order.boosterId.booster_info.service_settings.customServices
      : [];

    const rawFlatServices = [
      ...(Array.isArray(boosterProfile?.services) ? boosterProfile.services : []),
      ...(Array.isArray(order?.boosterId?.booster_info?.services) ? order.boosterId.booster_info.services : []),
      ...(Array.isArray(order?.boosterId?.booster_info?.service_settings?.enabledServices)
        ? order.boosterId.booster_info.service_settings.enabledServices
        : []),
    ];

    const gameCodesMap = new Map<
      string,
      {
        gameCode: string;
        servers: string[];
        ranks?: string[];
        roles?: string[];
        champions?: string[];
        services: Array<{ slug: string; name: string }>;
      }
    >();

    // Nếu Booster đã cấu hình customServices, CHỈ hiển thị các tựa game thực sự có ít nhất 1 dịch vụ đang bật
    // (không hiển thị game mới chỉ tick chọn ở selectedGames nhưng chưa cấu hình dịch vụ)
    const activeCustomServices = customServices.filter((cs: any) => {
      if (!cs || cs.isActive === false) return false;
      const slug = String(cs.slug || cs.serviceType || '').toLowerCase();
      if (slug === 'duo-boost') return false;
      if (selectedGames.length > 0) {
        const csCode = (cs.gameCode || cs.game || 'LOL').toUpperCase();
        const isSelected = selectedGames.some((sg: string) => {
          const g = (sg || '').toUpperCase();
          return (
            g === csCode ||
            (csCode === 'LOL' && (g === 'LMHT' || g === 'LEAGUE')) ||
            (csCode === 'TFT' && g === 'DTCL') ||
            (csCode === 'AOV' && g === 'LIENQUAN')
          );
        });
        if (!isSelected) return false;
      }
      return true;
    });

    if (activeCustomServices.length > 0) {
      activeCustomServices.forEach((cs: any) => {
        const code = (cs.gameCode || cs.game || 'LOL').toUpperCase();
        if (!gameCodesMap.has(code)) {
          const matchedProfile = profileGames.find(
            (pg: any) => (pg.gameCode || 'LOL').toUpperCase() === code
          );
          gameCodesMap.set(code, {
            gameCode: code,
            servers:
              Array.isArray(matchedProfile?.servers) && matchedProfile.servers.length > 0
                ? matchedProfile.servers
                : order?.boosterId?.booster_info?.service_settings?.servers || ['VN'],
            ranks: matchedProfile?.ranks,
            roles: matchedProfile?.roles,
            champions: matchedProfile?.champions,
            services: [],
          });
        }
      });
    } else if (customServices.length === 0) {
      // Fallback cho Booster cũ chưa có customServices
      profileGames.forEach((g: any) => {
        const code = (g.gameCode || 'LOL').toUpperCase();
        if (!gameCodesMap.has(code)) {
          gameCodesMap.set(code, {
            gameCode: code,
            servers: Array.isArray(g.servers) && g.servers.length > 0 ? g.servers : ['VN'],
            ranks: g.ranks,
            roles: g.roles,
            champions: g.champions,
            services: [],
          });
        }
      });
    }

    // 4. Nếu danh sách game trống, fallback theo game của đơn hàng hiện tại
    if (gameCodesMap.size === 0) {
      const defaultGame = (
        order?.snapshot?.gameCode ||
        order?.details?.game ||
        order?.details?.gameCode ||
        'LOL'
      ).toUpperCase();
      gameCodesMap.set(defaultGame, {
        gameCode: defaultGame,
        servers: ['VN'],
        services: [],
      });
    }

    // 5. Gắn danh sách dịch vụ chi tiết cho từng game
    for (const [code, gameEntry] of gameCodesMap.entries()) {
      const serviceList: Array<{ slug: string; name: string }> = [];
      const addedLabels = new Set<string>();

      // Lấy customServices thuộc game này
      const activeCustom = customServices.filter(
        (cs: any) => cs.isActive !== false && (cs.gameCode || cs.game || '').toUpperCase() === code
      );

      if (activeCustom.length > 0) {
        activeCustom.forEach((cs: any) => {
          const slug = cs.slug || cs.id;
          const label = formatBoosterServiceLabel(code, slug, cs.name);
          if (!addedLabels.has(label)) {
            addedLabels.add(label);
            serviceList.push({ slug, name: label });
          }
        });
      }

      // Nếu chưa có customServices riêng của game này, phân bổ từ flatServices
      if (serviceList.length === 0 && rawFlatServices.length > 0) {
        rawFlatServices.forEach((s: string) => {
          const cleanSlug = s.trim().toLowerCase();
          const label = formatBoosterServiceLabel(code, cleanSlug);
          if (!addedLabels.has(label)) {
            addedLabels.add(label);
            serviceList.push({ slug: cleanSlug, name: label });
          }
        });
      }

      // Nếu vẫn trống, fallback các dịch vụ cơ bản của game này
      if (serviceList.length === 0) {
        const defaultSlugs =
          code === 'VALORANT' ? ['rank-boost', 'placements'] : ['rank-boost', 'net-wins', 'matches'];
        defaultSlugs.forEach((slug) => {
          const label = formatBoosterServiceLabel(code, slug);
          if (!addedLabels.has(label)) {
            addedLabels.add(label);
            serviceList.push({ slug, name: label });
          }
        });
      }

      gameEntry.services = serviceList;
    }

    return Array.from(gameCodesMap.values());
  }, [order, boosterProfile]);

  // Lắng nghe sự kiện chuyển Tab từ Chat hoặc thẻ báo cáo tiến độ
  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      const target = e?.detail || 'PROGRESS';
      if (target === 'PROGRESS' || target === 'INFO') {
        setActiveTab(target);
      }
    };
    window.addEventListener('switch-order-tab', handleSwitchTab);
    return () => window.removeEventListener('switch-order-tab', handleSwitchTab);
  }, []);
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeCategory, setDisputeCategory] = useState('');
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);
  const [isWithdrawingDispute, setIsWithdrawingDispute] = useState(false);
  const [ingameName, setIngameName] = useState('');

  // Cancel Order Modal State
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);

  // Edit Account Modal State
  const [isEditAccountModalOpen, setIsEditAccountModalOpen] = useState(false);
  const [editAccountForm, setEditAccountForm] = useState({
    username: '',
    password: '',
    platform: 'Riot',
    server: 'VN',
    note: '',
  });
  const [isSubmittingEditAccount, setIsSubmittingEditAccount] = useState(false);

  // Settlement Modal State
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);
  const [settlementMode, setSettlementMode] = useState<'PAY' | 'REFUND'>('PAY');
  const [settleAmount, setSettleAmount] = useState(0);
  const [isProcessingSettlement, setIsProcessingSettlement] = useState(false);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [isServerModalOpen, setIsServerModalOpen] = useState(false);
  const [isRankMismatchModalOpen, setIsRankMismatchModalOpen] = useState(false);
  const [isEditQuoteModalOpen, setIsEditQuoteModalOpen] = useState(false);

  // Status Change Confirmation Modal State
  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    targetStatus: string;
    loading: boolean;
  }>({
    isOpen: false,
    targetStatus: '',
    loading: false,
  });

  // Delete Match Confirmation Modal State
  const [deleteMatchModal, setDeleteMatchModal] = useState<{
    isOpen: boolean;
    matchId: string | null;
    matchInfo?: {
      mode?: string;
      champion?: string;
      result?: string;
      lp_change?: number | string;
    } | null;
    loading: boolean;
  }>({
    isOpen: false,
    matchId: null,
    matchInfo: null,
    loading: false,
  });

  // Transactions State
  const [transactions, setTransactions] = useState<any[]>([]);

  // Coaching VOD state
  const [vodLink, setVodLink] = useState('');
  const [isUpdatingVod, setIsUpdatingVod] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Match Update State
  const [matchForm, setMatchForm] = useState({
    mode: 'Rank Đơn/Đôi', champion: '', result: 'WIN', lp_change: '', reason: ''
  });
  const [isAddingMatch, setIsAddingMatch] = useState(false);
  const [riotMatchId, setRiotMatchId] = useState('');
  const [recentMatches, setRecentMatches] = useState<string[]>([]);
  const [recentMatchDetails, setRecentMatchDetails] = useState<any[]>([]);
  const [isFetchingRiot, setIsFetchingRiot] = useState(false);
  const [liveLeagueInfo, setLiveLeagueInfo] = useState<any>(null);
  const [availableLeagues, setAvailableLeagues] = useState<any[]>([]);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [isMatchModalOpen, setIsMatchModalOpen] = useState(false);
  const [isCheckingRank, setIsCheckingRank] = useState(false);
  const [fetchedMatchData, setFetchedMatchData] = useState<any>(null);
  const [selectedMatchDetail, setSelectedMatchDetail] = useState<any>(null);
  const [loadingDetailMatchId, setLoadingDetailMatchId] = useState<string | null>(null);

  // Batch Matches State
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchInputText, setBatchInputText] = useState('');
  const [parsedBatchMatches, setParsedBatchMatches] = useState<Array<{
    matchId: string;
    lp_change: number;
    result: 'WIN' | 'LOSS';
    champion?: string;
    reason?: string;
    detail?: any;
  }>>([]);
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);
  const [isQuickAddingAov, setIsQuickAddingAov] = useState(false);
  const [isFetchingRiotBatch, setIsFetchingRiotBatch] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);

  // --- POLLING FALLBACK (Chỉ poll mỗi 25s khi tab đang mở và đơn chưa kết thúc) ---
  useEffect(() => {
    if (accessDenied) return;
    const isTerminalStatus = ['COMPLETED', 'CANCELLED', 'REFUNDED', 'REJECTED'].includes(
      order?.status || '',
    );
    if (isTerminalStatus) return;

    const interval = setInterval(() => {
      if (!id || document.hidden) return;
      fetch(`/api/orders/${id}`)
        .then((res) => {
          if (res.status === 403) {
            setAccessDenied(true);
            return null;
          }
          return res.json();
        })
        .then((data) => {
          if (data?.success && data?.order) {
            setOrder((prev: any) => ({ ...prev, ...data.order }));
            if (data.order.orderCode && id !== data.order.orderCode) {
              window.history.replaceState(null, '', `/orders/${data.order.orderCode}`);
            }
          }
        })
        .catch(() => {});
    }, 25000); // 25 giây (realtime đã đi qua Socket.IO)

    return () => clearInterval(interval);
  }, [id, accessDenied]);

  // Load User
  useEffect(() => {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) setUser(JSON.parse(userStr));
    } catch {
      localStorage.removeItem('user');
    }
  }, []);

  // Tải danh sách trận gần nhất theo đúng chế độ chơi của đơn hàng (Đơn/Đôi hoặc Linh Hoạt)
  const fetchRecentMatchesForOrder = async () => {
    const nameToCheck = (ingameName && ingameName.trim()) || order?.details?.ingame_name || order?.details?.account_username;
    if (!nameToCheck || !order?._id) return;

    const orderGame = (order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL').toUpperCase();
    const isValorant = orderGame.includes('VAL');
    const isLeveling = order?.serviceType === 'LEVELING' || Boolean(order?.details?.is_leveling);
    const rawQueue = String(order?.details?.queueType || order?.details?.queue_type || order?.serviceType || '').toUpperCase();
    const isFlexOrder = rawQueue.includes('FLEX') || rawQueue.includes('LINH');

    try {
      const res = await fetch('/api/games/player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: orderGame,
          server: order.details?.server || (isValorant ? 'ap' : 'VN'),
          name: nameToCheck.trim(),
          queueType: isLeveling ? 'ALL' : isFlexOrder ? 'FLEX' : 'SOLO_DUO',
          includeMatchDetails: true,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.recentMatches)) {
          setRecentMatches(data.recentMatches);
        }
        if (Array.isArray(data.recentMatchDetails)) {
          setRecentMatchDetails(data.recentMatchDetails);
        }
      }
    } catch (e) { }
  };

  // Tự động tải trận gần nhất khớp chế độ (kèm chi tiết W/L, Tướng, KDA) khi mở modal thêm trận
  useEffect(() => {
    if ((isMatchModalOpen || isBatchModalOpen) && recentMatchDetails.length === 0) {
      fetchRecentMatchesForOrder();
    }
  }, [isMatchModalOpen, isBatchModalOpen]);

  // Tự động lấy phiên bản DDragon mới nhất
  useEffect(() => {
    const fetchDDragonVersion = async () => {
      try {
        const cachedVersion = localStorage.getItem('ddragon_version');
        const cacheTime = localStorage.getItem('ddragon_version_time');
        const now = new Date().getTime();

        if (cachedVersion && cacheTime && (now - parseInt(cacheTime) < 3600000)) {
          setDDragonVersion(cachedVersion);
          return;
        }

        const res = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
        const versions = await res.json();
        if (versions && versions.length > 0) {
          setDDragonVersion(versions[0]);
          localStorage.setItem('ddragon_version', versions[0]);
          localStorage.setItem('ddragon_version_time', now.toString());
        }
      } catch (error) { console.error("Lỗi tải phiên bản DDragon, dùng bản dự phòng.", error); }
    };
    fetchDDragonVersion();
  }, []);

  // Fetch Order & Messages
  const fetchOrder = async () => {
    try {
      const orderRes = await fetch(`/api/orders/${id}`);
      if (!orderRes.ok) {
        if (orderRes.status === 403) {
          setAccessDenied(true);
          setLoading(false);
          return;
        }
        throw new Error('Failed to load order');
      }

      const orderData = await orderRes.json();
      if (orderData.success === false) {
        if (orderData.statusCode === 403 || orderData.message?.includes('quyền')) {
          setAccessDenied(true);
          setLoading(false);
          return;
        }
      }

      setOrder(orderData.order);
      setBoosterProfile(orderData.boosterProfile || null);

      // Tự động cập nhật URL theo mã đơn orderCode
      if (orderData.order?.orderCode && id !== orderData.order.orderCode) {
        window.history.replaceState(null, '', `/orders/${orderData.order.orderCode}`);
      }

      // Điền form sửa tài khoản
      setEditAccountForm({
        username: orderData.order?.details?.account_info?.username || orderData.order?.details?.account_username || orderData.order?.account_credentials?.username || '',
        password: orderData.order?.details?.account_info?.password || orderData.order?.details?.account_password || orderData.order?.account_credentials?.password || '',
        platform: orderData.order?.details?.account_info?.platform || orderData.order?.details?.account_type || 'Riot',
        server: orderData.order?.details?.server || 'VN',
        note: orderData.order?.details?.note || '',
      });

      if (orderData.order?.details?.ingame_name) {
        setIngameName(orderData.order.details.ingame_name);
      }
      if (orderData.order?.details?.vod_link) {
        setVodLink(orderData.order.details.vod_link);
      }

      const txnRes = await fetch(`/api/transactions?orderId=${orderData.order._id}`);
      if (txnRes.ok) {
        const txnData = await txnRes.json();
        setTransactions(txnData.transactions || []);
      }

    } catch (error) {
      console.error('Không tìm thấy hoặc không có quyền truy cập đơn hàng:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  // Handler Hủy đơn hàng và hoàn 100% tiền (Model B: tạo yêu cầu hoàn về STK ngân hàng; V1: hoàn vào ví)
  const handleCancelOrder = async (customerBankInfo?: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  }) => {
    if (!order) return;
    setIsSubmittingCancel(true);
    try {
      const res = await fetch(`/api/orders/${order.orderCode || order._id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: cancelReason || 'Khách hàng tự hủy trước khi Booster nhận đơn',
          ...(customerBankInfo ? { customerBankInfo } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Đã hủy đơn hàng và hoàn 100% tiền vào ví!');
        setIsCancelModalOpen(false);
        setOrder((prev: any) => ({ ...prev, status: 'CANCELLED' }));
        // Cập nhật số dư ví trong localStorage nếu có
        const newBalance = data.balance;
        if (newBalance !== undefined) {
          try {
            const currentStoredUser = JSON.parse(localStorage.getItem('user') || '{}');
            currentStoredUser.wallet_balance = newBalance;
            localStorage.setItem('user', JSON.stringify(currentStoredUser));
          } catch {
            // Bỏ qua nếu localStorage lỗi JSON
          }
          if (user) {
            setUser({ ...user, wallet_balance: newBalance });
          }
        }
        // Phát sự kiện toàn cục để Header / Navbar / Layout cập nhật tức thì số dư không cần F5
        window.dispatchEvent(new Event('user-updated'));
        window.dispatchEvent(new CustomEvent('wallet_update', { detail: { balance: newBalance } }));
      } else {
        toast.error(data.message || data.error || 'Lỗi khi hủy đơn hàng');
      }
    } catch (e) {
      toast.error('Lỗi kết nối khi hủy đơn');
    } finally {
      setIsSubmittingCancel(false);
    }
  };

  // Handler Cập nhật tài khoản game
  const handleSaveAccount = async () => {
    if (!order) return;
    setIsSubmittingEditAccount(true);
    try {
      const res = await fetch(`/api/orders/${order.orderCode || order._id}/account`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editAccountForm),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Cập nhật tài khoản game thành công!');
        setIsEditAccountModalOpen(false);
        const updatedDetails = {
          ...order.details,
          account_info: data.account_info || {
            username: editAccountForm.username,
            password: editAccountForm.password,
            platform: editAccountForm.platform,
          },
          server: editAccountForm.server,
          note: editAccountForm.note,
        };
        const updatedDispute = data.customerUpdatedAccountAt
          ? {
              ...(order.dispute || {}),
              customerUpdatedAccountAt: data.customerUpdatedAccountAt,
            }
          : order.dispute;

        setOrder((prev: any) => ({
          ...prev,
          details: updatedDetails,
          ...(updatedDispute ? { dispute: updatedDispute } : {}),
        }));

        socket.emit('update_order', {
          room: order._id,
          data: {
            details: updatedDetails,
            ...(updatedDispute ? { dispute: updatedDispute } : {}),
          },
        });
      } else {
        toast.error(data.message || data.error || 'Lỗi khi cập nhật tài khoản');
      }
    } catch (e) {
      toast.error('Lỗi kết nối khi cập nhật tài khoản');
    } finally {
      setIsSubmittingEditAccount(false);
    }
  };

  // Socket.io Integration
  useEffect(() => {
    if (!order?._id) return;
    if (!socket.connected) socket.connect();

    socket.emit('join_order', order._id);

    const handleOrderUpdate = (updatedData: any) => {
      console.log('Socket Order Update:', updatedData);
      setOrder((prev: any) => ({ ...prev, ...updatedData }));
    };

    socket.on('order_updated', handleOrderUpdate);

    return () => {
      socket.off('order_updated', handleOrderUpdate);
      socket.emit('leave_order', order._id);
    };
  }, [order?._id]);

  const handleUpdateStatus = (status: string) => {
    if (status === 'COMPLETED' && order) {
      const isCoachingOrder =
        String(order.serviceType || '').toUpperCase() === 'COACHING' ||
        Boolean(order.details?.is_coaching);

      if (!isCoachingOrder) {
        const matchCount = Array.isArray(order.match_history) ? order.match_history.length : 0;
        const isLevelingOrder =
          String(order.serviceType || '').toUpperCase() === 'LEVELING' ||
          Boolean(order.details?.is_leveling);
        const startLv = Number(order.details?.current_level ?? 1);
        const currentLv = Number(order.details?.actual_level ?? startLv);
        const hasLevelProgress = isLevelingOrder && currentLv > startLv;

        if (matchCount === 0 && !hasLevelProgress) {
          toast.error(
            'Đơn hàng chưa có trận đấu nào được cập nhật. Vui lòng thêm lịch sử trận đấu (hoặc tiến độ thực tế) trước khi báo cáo hoàn thành!',
          );
          return;
        }
      }
    }

    setStatusModal({
      isOpen: true,
      targetStatus: status,
      loading: false,
    });
  };

  const executeStatusUpdate = async () => {
    const status = statusModal.targetStatus;
    if (!status || !order?._id) return;

    setStatusModal((prev) => ({ ...prev, loading: true }));
    try {
      const endpoint = status === 'COMPLETED'
        ? `/api/orders/${order._id}/complete`
        : `/api/orders/${order._id}/status`;

      const method = status === 'COMPLETED' ? 'POST' : 'PATCH';
      const body = status === 'COMPLETED' ? {} : { status };

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const updatedOrder = data?.order;
        const nextStatus = updatedOrder?.status || status;

        if (status === 'IN_PROGRESS') {
          toast.success('Đã bắt đầu cày đơn hàng!');
        } else if (nextStatus === 'IN_PROGRESS') {
          toast.success('Đã báo cáo hoàn thành! Đang chờ khách hàng thanh toán phần còn lại.');
        } else {
          toast.success('Đã báo cáo hoàn thành đơn hàng!');
        }

        if (updatedOrder) {
          setOrder((prev: any) => ({ ...prev, ...updatedOrder }));
          socket.emit('update_order', {
            room: order._id,
            data: {
              status: updatedOrder.status,
              pricing: updatedOrder.pricing,
              snapshot: updatedOrder.snapshot,
              details: updatedOrder.details,
              payment: updatedOrder.payment,
            },
          });
        } else {
          setOrder((prev: any) => ({ ...prev, status: nextStatus }));
          socket.emit('update_order', { room: order._id, data: { status: nextStatus } });
        }

        if (status === 'COMPLETED') {
          fetchOrder();
          window.dispatchEvent(new Event('user-updated'));
        }
        setStatusModal({ isOpen: false, targetStatus: '', loading: false });
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || err.error || 'Lỗi cập nhật');
        setStatusModal((prev) => ({ ...prev, loading: false }));
      }
    } catch (e) {
      toast.error('Lỗi kết nối');
      setStatusModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleDispute = async () => {
    if (order.rating?.stars) {
      toast.error('Đơn hàng đã được nghiệm thu và đánh giá. Cổng khiếu nại đã đóng.');
      setIsDisputeModalOpen(false);
      return;
    }
    if (!disputeReason.trim()) return toast.error('Vui lòng nhập mô tả chi tiết');
    setIsSubmittingDispute(true);
    try {
      const res = await fetch(`/api/orders/${order._id}/dispute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: disputeReason.trim(),
          category: disputeCategory || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Đã gửi báo cáo thành công');
        setIsDisputeModalOpen(false);
        setDisputeReason('');
        setDisputeCategory('');
        await fetchOrder();
      } else {
        toast.error(data.message || data.error || 'Lỗi gửi khiếu nại');
      }
    } catch (e) {
      toast.error('Lỗi kết nối');
    } finally {
      setIsSubmittingDispute(false);
    }
  };

  const handleWithdrawDispute = async () => {
    if (!order?._id) return;
    setIsWithdrawingDispute(true);
    try {
      const res = await fetch(`/api/orders/${order._id}/withdraw-dispute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Đã rút khiếu nại thành công!');
        await fetchOrder();
        if (data.status) {
          socket.emit('update_order', {
            room: order._id,
            data: { status: data.status },
          });
        }
      } else {
        toast.error(data.message || data.error || 'Không thể rút khiếu nại');
      }
    } catch (e) {
      toast.error('Lỗi kết nối khi rút khiếu nại');
    } finally {
      setIsWithdrawingDispute(false);
    }
  };

  const handleOpenPayModal = (amount: number) => {
    setSettlementMode('PAY');
    setSettleAmount(amount);
    setIsSettlementModalOpen(true);
  };

  const handleOpenRefundModal = (amount: number) => {
    setSettlementMode('REFUND');
    setSettleAmount(amount);
    setIsSettlementModalOpen(true);
  };

  const handleConfirmSettlement = async () => {
    setIsProcessingSettlement(true);
    try {
      const endpoint = settlementMode === 'PAY'
        ? `/api/orders/${order._id}/settle`
        : `/api/orders/${order._id}/refund`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settlementMode === 'PAY' ? { amount: settleAmount } : {})
      });

      if (res.ok) {
        toast.success(settlementMode === 'PAY' ? 'Thanh toán thành công!' : 'Hoàn tiền thành công!');
        setIsSettlementModalOpen(false);
        window.location.reload();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Có lỗi xảy ra');
      }
    } catch (e) {
      toast.error('Lỗi kết nối');
    } finally {
      setIsProcessingSettlement(false);
    }
  };

  const handleUpdateVodLink = async () => {
    if (!vodLink.trim()) return toast.error('Vui lòng nhập link VOD');
    setIsUpdatingVod(true);
    try {
      const res = await fetch(`/api/orders/${order._id}/details`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vod_link: vodLink })
      });
      if (res.ok) {
        const data = await res.json();
        toast.success('Cập nhật link VOD thành công');
        setOrder((prev: any) => ({ ...prev, details: data.details }));
        socket.emit('update_order', { room: order._id, data: { details: data.details } });
      } else {
        const err = await res.json();
        toast.error(err.error || 'Lỗi cập nhật');
      }
    } catch (e) { toast.error('Lỗi kết nối'); }
    finally { setIsUpdatingVod(false); }
  };

  const handleSaveMatch = async (e: React.FormEvent) => {
    e.preventDefault();

    const orderGame = (order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL').toUpperCase();
    const isValorant = orderGame.includes('VAL');
    const pointUnit = isValorant ? 'RR' : 'LP';
    const rawQueue = String(order?.details?.queueType || order?.details?.queue_type || order?.serviceType || '').toUpperCase();
    const isFlexOrder = rawQueue.includes('FLEX') || rawQueue.includes('LINH');
    const isSoloDuoOrder = !isFlexOrder;

    // Validate 1: Trận đấu WIN không thể có giá trị RR/LP âm
    const parsedLpChange = Number(matchForm.lp_change);
    if (matchForm.result === 'WIN' && !Number.isNaN(parsedLpChange) && parsedLpChange < 0) {
      toast.error(`Trận đấu Thắng (WIN) không thể có giá trị ${pointUnit} âm (${parsedLpChange} ${pointUnit})!`);
      return;
    }

    // Validate 2: Không cho phép thêm 2 trận đấu trùng nhau trong danh sách
    if (!editingMatchId) {
      const incomingRiotId = String(
        riotMatchId || fetchedMatchData?.metadata?.matchid || fetchedMatchData?.metadata?.matchId || ''
      ).trim();
      const existingHistory = Array.isArray(order?.match_history) ? order.match_history : [];

      if (incomingRiotId) {
        const isDupById = existingHistory.some((m: any) => {
          const ids = [
            m?.riotMatchId,
            m?.matchId,
            m?.detail?.metadata?.matchid,
            m?.detail?.metadata?.matchId,
          ]
            .filter(Boolean)
            .map((v) => String(v).trim());
          return ids.includes(incomingRiotId);
        });
        if (isDupById) {
          toast.error('Trận đấu này đã tồn tại trong danh sách Tiến độ & Trận đấu! Không thể thêm 2 trận trùng nhau.');
          return;
        }
      } else if (matchForm.reason?.trim()) {
        const normChamp = String(matchForm.champion || '').trim().toLowerCase();
        const normReason = String(matchForm.reason || '').trim().toLowerCase();
        const isDupManual = existingHistory.some(
          (m: any) =>
            String(m?.champion || '').trim().toLowerCase() === normChamp &&
            String(m?.result || '').toUpperCase() === String(matchForm.result || '').toUpperCase() &&
            Number(m?.lp_change || 0) === parsedLpChange &&
            String(m?.reason || '').trim().toLowerCase() === normReason
        );
        if (isDupManual) {
          toast.error('Trận đấu này bị trùng với một trận đã có trong danh sách Tiến độ & Trận đấu!');
          return;
        }
      }
    }

    // Giới hạn số trận đấu đối với Cày Theo Số Trận Thắng (tính theo trận Thắng) hoặc Phân Hạng Đầu Mùa (tính tổng trận)
    const isMatchesService = order?.serviceType === 'MATCHES' || order?.details?.is_matches;
    const isPlacementsService = order?.serviceType === 'PLACEMENTS' || order?.details?.is_placements;
    if (!editingMatchId && (isMatchesService || isPlacementsService)) {
      const maxAllowed = Number(order?.details?.match_count || order?.details?.placement_matches || order?.details?.matches || order?.details?.steps_count || order?.details?.num_games || (isMatchesService ? 10 : 5));
      if (isMatchesService) {
        const currentWins = (order?.match_history || []).filter((m: any) => m.result === 'WIN').length;
        if (currentWins >= maxAllowed) {
          toast.error(`Đơn hàng đã đạt đủ ${currentWins}/${maxAllowed} trận thắng theo cam kết. Bạn có thể báo cáo hoàn thành!`);
          return;
        }
      } else {
        const currentCount = order?.match_history?.length || 0;
        if (currentCount >= maxAllowed) {
          toast.error(`Đơn hàng đã cập nhật đủ ${currentCount}/${maxAllowed} trận theo yêu cầu. Không thể thêm trận vượt quá giới hạn!`);
          return;
        }
      }
    }

    // Validate Queue trước khi lưu nếu có dữ liệu chi tiết (Bỏ qua cho đơn Cày Cấp Độ vì acc chưa mở khóa Rank)
    const isLevelingOrder = order?.serviceType === 'LEVELING' || Boolean(order?.details?.is_leveling);
    if (!editingMatchId && fetchedMatchData && !isLevelingOrder) {
      if (!isValorant && fetchedMatchData.info?.queueId !== undefined) {
        const matchQueueId = Number(fetchedMatchData.info.queueId);
        if (isSoloDuoOrder && matchQueueId !== 420) {
          toast.error(`Vui lòng điền đúng ID trận đấu thuộc Chế độ Đơn / Đôi! (Trận đấu này thuộc ${getLolQueueName(matchQueueId)})`);
          return;
        }
        if (isFlexOrder && matchQueueId !== 440) {
          toast.error(`Vui lòng điền đúng ID trận đấu thuộc Chế độ Linh hoạt! (Trận đấu này thuộc ${getLolQueueName(matchQueueId)})`);
          return;
        }
      }
      if (isValorant) {
        const mode = (fetchedMatchData.metadata?.mode || fetchedMatchData.mode || '').toLowerCase();
        if (mode && mode !== 'competitive') {
          toast.error(`Vui lòng điền đúng ID trận đấu thuộc Chế độ Xếp Hạng (Competitive)!`);
          return;
        }
      }
    }

    setIsAddingMatch(true);
    try {
      const method = editingMatchId ? 'PUT' : 'POST';
      const body = {
        ...matchForm,
        matchId: editingMatchId, // Only for PUT
        leagueInfo: liveLeagueInfo,
        detail: sanitizeMatchDetailClient(fetchedMatchData), // Gửi chi tiết trận đấu đã làm gọn siêu nhẹ
        riotMatchId // Gửi ID trận đấu
      };

      const res = await fetch(`/api/orders/${order._id}/matches`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        const data = await res.json();
        setOrder((prev: any) => ({
          ...prev,
          match_history: data.match_history,
          details: data.details || prev.details,
        }));
        setMatchForm({ mode: 'Rank Đơn/Đôi', champion: '', result: 'WIN', lp_change: '', reason: '' });
        setEditingMatchId(null);
        toast.success(editingMatchId ? 'Đã cập nhật trận đấu' : 'Đã thêm trận đấu mới');
        setIsMatchModalOpen(false); // Đóng modal sau khi lưu thành công
        setLiveLeagueInfo(null); // Reset live info
        setFetchedMatchData(null);
        setRiotMatchId('');

        // Real-time broadcast
        socket.emit('update_order', { room: order._id, data: { match_history: data.match_history, details: data.details } });
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData?.message || 'Không thể lưu trận đấu');
      }
    } catch (e) { toast.error('Lỗi cập nhật'); }
    finally { setIsAddingMatch(false); }
  };

  const handleEditMatch = (match: any) => {
    setMatchForm({
      mode: match.mode || 'Rank Đơn/Đôi',
      champion: match.champion,
      result: match.result,
      lp_change: match.lp_change?.toString() || '',
      reason: match.reason || ''
    });
    setEditingMatchId(match._id);
    setFetchedMatchData(match.detail); // Load existing detail if any
    setRiotMatchId(match.riotMatchId || '');
    setIsMatchModalOpen(true); // Mở modal thay vì scroll
  };

  const handlePromptDeleteMatch = (match: any) => {
    setDeleteMatchModal({
      isOpen: true,
      matchId: match._id || match.match_id,
      matchInfo: {
        mode: match.mode,
        champion: match.champion,
        result: match.result,
        lp_change: match.lp_change,
      },
      loading: false,
    });
  };

  // Xóa toàn bộ lịch sử trận đấu của đơn hàng (chỉ Booster đang cày hoặc Admin)
  const handleDeleteAllMatches = async () => {
    if (!order?._id) return;
    try {
      const res = await fetch(`/api/orders/${order._id}/matches?matchId=ALL`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        toast.success('Đã xóa toàn bộ lịch sử trận đấu!');
        fetchOrder();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || err.error || 'Không thể xóa danh sách trận đấu');
      }
    } catch {
      toast.error('Lỗi kết nối khi xóa danh sách trận đấu');
    }
  };

  const handleConfirmDeleteMatch = async () => {
    if (!deleteMatchModal.matchId) return;
    setDeleteMatchModal((prev) => ({ ...prev, loading: true }));
    try {
      const res = await fetch(`/api/orders/${order._id}/matches?matchId=${deleteMatchModal.matchId}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setOrder((prev: any) => ({ ...prev, match_history: data.match_history }));
        toast.success('Đã xóa trận đấu thành công');
        socket.emit('update_order', { room: order._id, data: { match_history: data.match_history } });
        setDeleteMatchModal({ isOpen: false, matchId: null, matchInfo: null, loading: false });
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || err.message || 'Lỗi xóa trận đấu');
      }
    } catch (e) { toast.error('Lỗi kết nối'); }
    finally { setDeleteMatchModal((prev) => ({ ...prev, loading: false })); }
  };

  const handleCancelEdit = () => {
    setMatchForm({ mode: 'Rank Đơn/Đôi', champion: '', result: 'WIN', lp_change: '', reason: '' });
    setEditingMatchId(null);
    setFetchedMatchData(null);
    setRiotMatchId('');
    setIsMatchModalOpen(false);
  };

  // Parser xử lý chuỗi dán danh sách trận đấu (Tự động deduplicate loại bỏ ID trùng lặp)
  const handleParseBatchText = (text: string) => {
    setBatchInputText(text);
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const parsed: Array<{
      matchId: string;
      lp_change: number;
      result: 'WIN' | 'LOSS';
      champion?: string;
      reason?: string;
      detail?: any;
    }> = [];
    const seenMatchIds = new Set<string>();
    let duplicateCount = 0;

    for (const line of lines) {
      const tokens = line.split(/[\s,\t]+/).map((t) => t.trim()).filter(Boolean);
      if (tokens.length === 0) continue;

      let matchId = '';
      let lp = 0;
      let foundLp = false;

      for (const token of tokens) {
        const isLolMatch = /^[A-Za-z0-9]+_\d+$/.test(token) || /^\d{8,14}$/.test(token);
        const isValMatch = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(token) || /^[0-9a-fA-F]{32}$/.test(token);

        if (!matchId && (isLolMatch || isValMatch)) {
          matchId = token.includes('_') || isValMatch ? token : `VN2_${token}`;
        } else if (!foundLp && /^[+-]?\d+$/.test(token)) {
          lp = parseInt(token, 10);
          foundLp = true;
        }
      }

      if (matchId) {
        if (seenMatchIds.has(matchId)) {
          duplicateCount++;
          continue; // Tự động loại bỏ ID trùng lặp
        }
        seenMatchIds.add(matchId);

        parsed.push({
          matchId,
          lp_change: lp,
          result: lp < 0 ? 'LOSS' : 'WIN',
          champion: '',
          reason: `Match: ${matchId}`,
        });
      }
    }

    setParsedBatchMatches(parsed);
    if (duplicateCount > 0) {
      toast.info(`Đã tự động loại bỏ ${duplicateCount} ID trận đấu bị trùng lặp.`);
    }
  };

  // Tự động kéo thông tin Tướng / Đặc vụ & KDA cho tất cả các trận
  const handleAutoFetchRiotForBatch = async () => {
    if (parsedBatchMatches.length === 0) return toast.warning('Chưa có trận đấu nào để tra cứu');
    setIsFetchingRiotBatch(true);
    try {
      const orderGame = (order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL').toUpperCase();
      const isValorant = orderGame.includes('VAL');
      const server = order.details?.server || (isValorant ? 'ap' : 'VN');
      const targetName = order.details?.ingame_name || order.details?.account_username || ingameName;

      const updated = await Promise.all(
        parsedBatchMatches.map(async (m) => {
          try {
            const res = await fetch('/api/games/match', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ game: orderGame, matchId: m.matchId, server, targetName }),
            });
            if (res.ok) {
              const data = await res.json();
              const p = data.participant;
              return {
                ...m,
                champion: p?.championName || m.champion || (isValorant ? 'Valorant Agent' : 'League Champion'),
                result: p ? (p.win ? 'WIN' : 'LOSS') : m.result,
                reason: p ? `KDA: ${p.kills}/${p.deaths}/${p.assists}${p.score ? ` (${p.score} pts)` : ''}` : m.reason,
                detail: sanitizeMatchDetailClient(data.match),
              };
            }
          } catch (e) { }
          return m;
        })
      );

      setParsedBatchMatches(updated);
      toast.success(`Đã tải thông tin ${isValorant ? 'Đặc vụ & KDA từ Valorant' : 'Tướng & KDA từ Riot Games'}!`);
    } catch (e) {
      toast.error('Lỗi khi tải thông tin trận đấu');
    } finally {
      setIsFetchingRiotBatch(false);
    }
  };

  // Lưu nhanh nhiều trận Riot (LMHT / Valorant) được tích chọn trực tiếp trong MatchFormModal
  const handleSaveSelectedRiotMatches = async (
    items: Array<{
      matchId: string;
      champion: string;
      result: 'WIN' | 'LOSS';
      lp_change: number;
      reason?: string;
      detail?: any;
    }>
  ) => {
    if (!items || items.length === 0) return;
    setIsSubmittingBatch(true);
    try {
      const orderGame = (
        order?.snapshot?.gameCode ||
        order?.details?.game ||
        order?.details?.gameCode ||
        'LOL'
      ).toUpperCase();
      const isValorant = orderGame.includes('VAL');
      const server = order.details?.server || (isValorant ? 'ap' : 'VN');
      const targetName =
        order.details?.ingame_name || order.details?.account_username || ingameName;
      const pointUnit = isValorant ? 'RR' : 'LP';

      const invalidWin = items.find((m) => m.result === 'WIN' && Number(m.lp_change) < 0);
      if (invalidWin) {
        toast.error(
          `Trận Thắng (${invalidWin.champion || invalidWin.matchId}) không thể có ${pointUnit} âm!`
        );
        return;
      }

      const hydrated = await Promise.all(
        items.map(async (m) => {
          let detail = m.detail || null;
          let champion = m.champion;
          let result: 'WIN' | 'LOSS' = m.result;
          let reason = m.reason || '';

          if (!detail && m.matchId) {
            try {
              const res = await fetch('/api/games/match', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  game: orderGame,
                  matchId: m.matchId,
                  server,
                  targetName,
                }),
              });
              if (res.ok) {
                const data = await res.json();
                const p = data.participant;
                detail = data.match || null;
                if (p?.championName) champion = p.championName;
                if (p) result = p.win ? 'WIN' : 'LOSS';
                if (p && !reason) {
                  reason = `KDA: ${p.kills}/${p.deaths}/${p.assists}`;
                }
              }
            } catch {}
          }

          const isLevelingOrder = order?.serviceType === 'LEVELING' || Boolean(order?.details?.is_leveling);
          return {
            matchId: m.matchId,
            riotMatchId: m.matchId,
            champion: champion || (isValorant ? 'Valorant Agent' : 'Champion'),
            result,
            lp_change: isLevelingOrder ? 0 : Number(m.lp_change) || 0,
            reason,
            mode: isValorant
              ? 'Competitive'
              : isLevelingOrder
                ? getLolQueueName(Number(detail?.info?.queueId || 0)) || 'Đấu Thường / ARAM / Máy'
                : 'Rank Đơn/Đôi',
            detail: sanitizeMatchDetailClient(detail),
          };
        })
      );

      // Dedupe theo matchId phía client trước khi gửi
      const seenClientIds = new Set<string>();
      const dedupedHydrated = hydrated.filter((item: any) => {
        const key = String(item.riotMatchId || item.matchId || '').trim().toLowerCase();
        if (!key) return true;
        if (seenClientIds.has(key)) return false;
        seenClientIds.add(key);
        return true;
      });

      const res = await fetch(`/api/orders/${order._id}/matches/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matches: dedupedHydrated }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.success(data.message || `Đã thêm thành công ${data.addedCount ?? dedupedHydrated.length} trận đấu!`);
        setIsMatchModalOpen(false);
        fetchOrder();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || err.error || 'Lỗi khi lưu danh sách trận đấu');
      }
    } catch {
      toast.error('Lỗi kết nối khi lưu danh sách trận đấu');
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  // Lưu danh sách trận hàng loạt vào đơn hàng (tự động fetch KDA & Detail nếu chưa có)
  const handleSaveBatchMatches = async () => {
    if (parsedBatchMatches.length === 0) return toast.warning('Danh sách trận đấu đang trống');
    setIsSubmittingBatch(true);
    try {
      const orderGame = (order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL').toUpperCase();
      const isValorant = orderGame.includes('VAL');
      const server = order.details?.server || (isValorant ? 'ap' : 'VN');
      const targetName = order.details?.ingame_name || order.details?.account_username || ingameName;

      const rawQueue = String(order?.details?.queueType || order?.details?.queue_type || order?.serviceType || '').toUpperCase();
      const isFlexOrder = rawQueue.includes('FLEX') || rawQueue.includes('LINH');
      const isSoloDuoOrder = !isFlexOrder;

      const invalidQueueMatches: { matchId: string; queueName: string }[] = [];

      // Tự động kéo KDA & Detail cho bất kỳ trận nào chưa có trước khi lưu
      const matchesToSave = await Promise.all(
        parsedBatchMatches.map(async (m) => {
          let detail = m.detail;
          let champion = m.champion;
          let result = m.result;
          let reason = m.reason;

          if (!detail || !champion) {
            try {
              const res = await fetch('/api/games/match', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ game: orderGame, matchId: m.matchId, server, targetName }),
              });
              if (res.ok) {
                const data = await res.json();
                const p = data.participant;
                detail = data.match || null;
                champion = p?.championName || m.champion || (isValorant ? 'Valorant Agent' : 'League Champion');
                result = p ? (p.win ? 'WIN' : 'LOSS') : m.result;
                reason = p ? `KDA: ${p.kills}/${p.deaths}/${p.assists}${p.score ? ` (${p.score} pts)` : ''}` : m.reason;
              }
            } catch (e) { }
          }

          // Kiểm tra tính hợp lệ của chế độ trận đấu (Bỏ qua cho đơn Cày Cấp Độ vì chơi Đấu Thường / ARAM / Đấu Máy)
          const isLevelingOrderBulk = order?.serviceType === 'LEVELING' || Boolean(order?.details?.is_leveling);
          if (!isLevelingOrderBulk && !isValorant && detail?.info?.queueId !== undefined) {
            const qId = Number(detail.info.queueId);
            if (isSoloDuoOrder && qId !== 420) {
              invalidQueueMatches.push({ matchId: m.matchId, queueName: getLolQueueName(qId) });
            } else if (isFlexOrder && qId !== 440) {
              invalidQueueMatches.push({ matchId: m.matchId, queueName: getLolQueueName(qId) });
            }
          }

          return {
            ...m,
            riotMatchId: m.matchId,
            champion,
            result,
            reason,
            detail: sanitizeMatchDetailClient(detail),
          };
        })
      );

      if (invalidQueueMatches.length > 0) {
        toast.error(
          `Vui lòng điền đúng ID trận đấu thuộc ${isSoloDuoOrder ? 'Chế độ Đơn / Đôi' : 'Chế độ Linh hoạt'}! Phát hiện ${invalidQueueMatches.length} trận sai chế độ: ${invalidQueueMatches.map(x => `${x.matchId} (${x.queueName})`).join(', ')}`,
          { duration: 8000 }
        );
        setIsSubmittingBatch(false);
        return;
      }

      // Kiểm tra điểm âm cho trận WIN & kiểm tra trùng lặp trong batch hoặc với lịch sử đơn hàng
      const pointUnit = isValorant ? 'RR' : 'LP';
      const invalidWinMatch = matchesToSave.find(
        (m) => m.result === 'WIN' && Number(m.lp_change) < 0
      );
      if (invalidWinMatch) {
        toast.error(
          `Trận đấu Thắng (${invalidWinMatch.matchId || invalidWinMatch.champion}) không thể có giá trị ${pointUnit} âm (${invalidWinMatch.lp_change} ${pointUnit})!`
        );
        setIsSubmittingBatch(false);
        return;
      }

      const existingIds = new Set<string>(
        (order?.match_history || [])
          .flatMap((m: any) => [
            m?.riotMatchId,
            m?.matchId,
            m?.detail?.metadata?.matchid,
            m?.detail?.metadata?.matchId,
          ])
          .filter(Boolean)
          .map((v: any) => String(v).trim())
      );
      const seenBatchIds = new Set<string>();
      const duplicateIds: string[] = [];
      for (const m of matchesToSave) {
        const rid = String(m.riotMatchId || m.matchId || '').trim();
        if (!rid) continue;
        if (existingIds.has(rid) || seenBatchIds.has(rid)) {
          duplicateIds.push(rid);
        } else {
          seenBatchIds.add(rid);
        }
      }
      if (duplicateIds.length > 0) {
        toast.error(
          `Phát hiện ${duplicateIds.length} trận đấu bị trùng lặp (${duplicateIds.slice(0, 3).join(', ')}). Vui lòng xóa trận trùng trước khi lưu!`
        );
        setIsSubmittingBatch(false);
        return;
      }

      // Giới hạn số trận đấu đối với Cày Theo Số Trận Thắng (tính theo trận Thắng) hoặc Phân Hạng Đầu Mùa (tính tổng trận)
      const isMatchesBatch = order?.serviceType === 'MATCHES' || order?.details?.is_matches;
      const isPlacementsBatch = order?.serviceType === 'PLACEMENTS' || order?.details?.is_placements;
      if (isMatchesBatch || isPlacementsBatch) {
        const maxAllowed = Number(order?.details?.match_count || order?.details?.placement_matches || order?.details?.matches || order?.details?.steps_count || order?.details?.num_games || (isMatchesBatch ? 10 : 5));
        if (isMatchesBatch) {
          const currentWins = (order?.match_history || []).filter((m: any) => m.result === 'WIN').length;
          const remainingWins = Math.max(0, maxAllowed - currentWins);
          const incomingWins = matchesToSave.filter((m: any) => m.result === 'WIN').length;
          if (remainingWins === 0) {
            toast.error(`Đơn hàng đã đạt đủ ${maxAllowed}/${maxAllowed} trận thắng! Không cần thêm trận mới.`);
            setIsSubmittingBatch(false);
            return;
          }
          if (incomingWins > remainingWins) {
            toast.error(`Đơn hàng chỉ còn thiếu ${remainingWins} trận thắng nữa là đủ ${maxAllowed} trận thắng (bạn đang chọn ${incomingWins} trận thắng)!`);
            setIsSubmittingBatch(false);
            return;
          }
        } else {
          const currentCount = order?.match_history?.length || 0;
          const remaining = maxAllowed - currentCount;
          if (remaining <= 0) {
            toast.error(`Đơn hàng đã cập nhật đủ ${maxAllowed}/${maxAllowed} trận! Không thể thêm trận mới.`);
            setIsSubmittingBatch(false);
            return;
          }
          if (matchesToSave.length > remaining) {
            toast.error(`Đơn hàng chỉ còn thiếu ${remaining} trận nữa là đủ ${maxAllowed} trận. Bạn đang chọn nhập ${matchesToSave.length} trận!`);
            setIsSubmittingBatch(false);
            return;
          }
        }
      }

      // Dedupe theo matchId phía client trước khi gửi
      const seenBatchClientIds = new Set<string>();
      const dedupedMatchesToSave = matchesToSave.filter((item: any) => {
        const key = String(item.riotMatchId || item.matchId || '').trim().toLowerCase();
        if (!key) return true;
        if (seenBatchClientIds.has(key)) return false;
        seenBatchClientIds.add(key);
        return true;
      });

      const res = await fetch(`/api/orders/${order._id}/matches/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matches: dedupedMatchesToSave }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrder((prev: any) => ({
          ...prev,
          match_history: data.match_history,
          details: data.details || prev.details,
        }));
        toast.success(data.message || `Đã thêm thành công ${matchesToSave.length} trận đấu!`);
        socket.emit('update_order', {
          room: order._id,
          data: { match_history: data.match_history, details: data.details },
        });
        setIsBatchModalOpen(false);
        setBatchInputText('');
        setParsedBatchMatches([]);
      } else {
        toast.error(data.message || data.error || 'Lỗi lưu danh sách trận');
      }
    } catch (e: any) {
      toast.error(e.message || 'Lỗi kết nối khi lưu danh sách trận');
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  // Cập nhật nhanh 1 chạm cho Liên Quân Mobile (AOV) — không cần API public
  const handleQuickAddAovMatches = async ({
    result,
    count,
    champion,
    starsPerMatch,
    reason,
  }: {
    result: 'WIN' | 'LOSS';
    count: number;
    champion?: string;
    starsPerMatch?: number;
    reason?: string;
  }) => {
    if (!order?._id || count <= 0 || isQuickAddingAov) return;
    setIsQuickAddingAov(true);
    try {
      const stars =
        typeof starsPerMatch === 'number' && !Number.isNaN(starsPerMatch)
          ? starsPerMatch
          : result === 'WIN'
          ? 1
          : -1;
      const now = Date.now();
      const matchesPayload = Array.from({ length: count }).map((_, i) => ({
        mode: 'Đấu Hạng Liên Quân',
        champion: (champion || '').trim() || 'Đấu Hạng Liên Quân',
        result,
        lp_change: stars,
        reason: (reason || '').trim(),
        timestamp: new Date(now + i * 1000).toISOString(),
      }));

      const res = await fetch(`/api/orders/${order._id}/matches/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matches: matchesPayload }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrder((prev: any) => ({
          ...prev,
          match_history: data.match_history,
          details: data.details || prev.details,
        }));
        toast.success(
          `Đã cập nhật nhanh ${count} trận ${result === 'WIN' ? 'Thắng' : 'Thua'} (${
            stars * count > 0 ? `+${stars * count}` : stars * count
          } Sao)!`
        );
        socket.emit('update_order', {
          room: order._id,
          data: { match_history: data.match_history, details: data.details },
        });
      } else {
        toast.error(data.message || data.error || 'Lỗi cập nhật nhanh trận đấu');
      }
    } catch {
      toast.error('Lỗi kết nối khi cập nhật nhanh trận đấu');
    } finally {
      setIsQuickAddingAov(false);
    }
  };

  // Lưu danh sách nhiều trận AOV tùy biến (mỗi trận có Tướng, Thắng/Thua và số Sao riêng: +1/+2/+3 hoặc -1/0)
  const handleSaveAovCustomMatches = async (
    rows: Array<{ champion: string; result: 'WIN' | 'LOSS'; stars: number; reason?: string }>,
    sharedNote?: string
  ) => {
    if (!order?._id || !rows.length || isQuickAddingAov) return;
    setIsQuickAddingAov(true);
    try {
      const now = Date.now();
      const matchesPayload = rows.map((r, i) => ({
        mode: 'Đấu Hạng Liên Quân',
        champion: (r.champion || '').trim() || 'Đấu Hạng Liên Quân',
        result: r.result,
        lp_change: Number(r.stars) || 0,
        reason: (r.reason || sharedNote || '').trim(),
        timestamp: new Date(now + i * 1000).toISOString(),
      }));

      const res = await fetch(`/api/orders/${order._id}/matches/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matches: matchesPayload }),
      });
      const data = await res.json();
      if (res.ok) {
        const totalStars = matchesPayload.reduce((sum, m) => sum + m.lp_change, 0);
        setOrder((prev: any) => ({
          ...prev,
          match_history: data.match_history,
          details: data.details || prev.details,
        }));
        toast.success(
          `Đã lưu ${matchesPayload.length} trận Liên Quân (${
            totalStars > 0 ? `+${totalStars}` : totalStars
          } Sao)!`
        );
        socket.emit('update_order', {
          room: order._id,
          data: { match_history: data.match_history, details: data.details },
        });
      } else {
        toast.error(data.message || data.error || 'Lỗi lưu danh sách trận Liên Quân');
      }
    } catch {
      toast.error('Lỗi kết nối khi lưu danh sách trận Liên Quân');
    } finally {
      setIsQuickAddingAov(false);
    }
  };

  // Xem chi tiết trận đấu (mở ngay nếu đã có detail, hoặc tự động fetch on-the-fly nếu chưa có)
  const handleViewMatchDetail = async (match: any) => {
    if (match.detail) {
      setSelectedMatchDetail(match.detail);
      return;
    }

    const matchIdToFetch = (match.riotMatchId || match.match_id || '').trim();
    if (!matchIdToFetch) {
      return toast.warning('Trận đấu này không có Match ID để tra cứu chi tiết');
    }

    setLoadingDetailMatchId(match.match_id || matchIdToFetch);
    try {
      // 1. Ưu tiên đọc chi tiết đã lưu sẵn trong DB (< 30ms) thay vì gọi API Riot/HenrikDev bên ngoài
      const dbKey = encodeURIComponent(String(match.match_id || match._id || matchIdToFetch));
      const dbRes = await fetch(`/api/orders/${order._id}/matches/${dbKey}`, {
        credentials: 'include',
      });
      if (dbRes.ok) {
        const dbData = await dbRes.json().catch(() => ({}));
        if (dbData?.detail) {
          match.detail = dbData.detail;
          setSelectedMatchDetail(dbData.detail);
          return;
        }
      }

      // 2. Fallback: Gọi API Riot/HenrikDev nếu trận chưa lưu detail trong DB
      const orderGame = (order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL').toUpperCase();
      const isValorant = orderGame.includes('VAL');
      const server = order.details?.server || (isValorant ? 'ap' : 'VN');
      const targetName = order.details?.ingame_name || order.details?.account_username || ingameName;

      const res = await fetch('/api/games/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: orderGame,
          matchId: matchIdToFetch,
          server,
          targetName,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(
          sanitizeLookupErrorMessage(data, 'Không thể lấy thông tin chi tiết trận đấu')
        );
      }

      if (!data.match) {
        throw new Error('Không tìm thấy dữ liệu chi tiết của trận đấu');
      }

      // Cập nhật lại vào local state để lần sau bấm mắt xem là hiện ngay
      setOrder((prev: any) => {
        if (!prev?.match_history) return prev;
        const updated = prev.match_history.map((m: any) => {
          if ((m.match_id && m.match_id === match.match_id) || m.riotMatchId === matchIdToFetch) {
            return { ...m, detail: data.match };
          }
          return m;
        });
        return { ...prev, match_history: updated };
      });

      setSelectedMatchDetail(data.match);
    } catch (e: any) {
      toast.error(e.message || 'Lỗi khi tải chi tiết trận đấu');
    } finally {
      setLoadingDetailMatchId(null);
    }
  };

  // Áp dụng và lưu bậc Rank được chọn từ danh sách Leagues của Riot
  const applySelectedLeague = async (league: any, playerTag?: string) => {
    if (!order?._id) return;
    const orderGame = (order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL').toUpperCase();
    const isApexTier = ['MASTER', 'GRANDMASTER', 'CHALLENGER', 'RADIANT'].includes(league.tier?.toUpperCase());
    const tierVi = formatRankDisplayVi(league.tier, orderGame);
    const formattedRank = isApexTier ? tierVi : `${tierVi}${league.rank ? ' ' + league.rank : ''}`;
    const nameToSave = playerTag || (ingameName && ingameName.trim()) || order.details?.ingame_name || order.details?.account_username;

    const updateBody = {
      ingame_name: nameToSave,
      current_rank: formattedRank,
      current_lp: league.leaguePoints ?? 0
    };

    setLiveLeagueInfo(league);

    try {
      const patchRes = await fetch(`/api/orders/${order._id}/details`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateBody)
      });
      if (!patchRes.ok) {
        const patchErr = await patchRes.json().catch(() => ({}));
        throw new Error(patchErr.message || 'Lỗi khi lưu thông tin Rank vào đơn hàng');
      }

      toast.success(`Đã áp dụng: ${formattedRank} - ${league.leaguePoints ?? 0} LP (${league.queueType === 'RANKED_SOLO_5x5' ? 'Đơn/Đôi' : league.queueType === 'COMPETITIVE' ? 'Competitive' : 'Linh Hoạt'})`);

      // Cập nhật UI local
      setOrder((prev: any) => ({
        ...prev,
        details: { ...prev.details, ...updateBody }
      }));

      // Real-time broadcast
      socket.emit('update_order', { room: order._id, data: { details: { ...order.details, ...updateBody } } });
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi lưu bậc Rank');
    }
  };

  // Hàm check Rank và Lưu (Dùng chung cho cả nút Check & Lưu của Booster và nút Refresh)
  const handleCheckAndSaveRank = async () => {
    // Nếu đơn hàng đã có ingame_name (do khách khai báo từ đầu), KHÓA CHẶT tên này, Booster không thể can thiệp
    const lockedIngame = order.details?.ingame_name;
    const nameToCheck = lockedIngame || (ingameName && ingameName.trim()) || order.details?.account_username;

    if (!nameToCheck) return toast.error('Vui lòng nhập tên Ingame');

    const orderGame = (order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL').toUpperCase();
    const isValorant = orderGame.includes('VAL');
    const isRiot = ['LOL', 'LEAGUE_OF_LEGENDS', 'VALORANT', 'VAL', 'TFT'].some((code) =>
      orderGame.includes(code)
    );

    // ĐỐI VỚI GAME NON-RIOT (NHƯ LIÊN QUÂN AOV, CS2, PUBG, TRUY KÍCH...):
    // Không có Riot API, chỉ lưu tên nhân vật/ingame trực tiếp vào đơn hàng
    if (!isRiot) {
      if (lockedIngame) {
        return toast.info('Tên nhân vật đã được cố định với đơn hàng');
      }
      setIsCheckingRank(true);
      try {
        const updateBody = { ingame_name: nameToCheck.trim() };
        const patchRes = await fetch(`/api/orders/${order._id}/details`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updateBody),
        });
        if (!patchRes.ok) {
          const patchErr = await patchRes.json().catch(() => ({}));
          throw new Error(patchErr.message || 'Lỗi khi lưu thông tin Ingame vào đơn hàng');
        }

        setOrder((prev: any) => ({
          ...prev,
          details: { ...prev.details, ...updateBody },
        }));
        setIngameName(nameToCheck.trim());
        toast.success(`Đã lưu tên nhân vật (${orderGame}): ${nameToCheck.trim()}`);
        socket.emit('update_order', {
          room: order._id,
          data: { details: { ...order.details, ...updateBody } },
        });
      } catch (e: any) {
        toast.error(e.message || 'Lỗi lưu thông tin Ingame');
      } finally {
        setIsCheckingRank(false);
      }
      return;
    }

    const isLeveling = order?.serviceType === 'LEVELING' || Boolean(order?.details?.is_leveling);
    const rawQueue = String(order.details?.queueType || order.details?.queue_type || order.serviceType || '').toUpperCase();
    const isFlexOrder = rawQueue.includes('FLEX') || rawQueue.includes('LINH');
    const targetQueue = isValorant ? 'COMPETITIVE' : (isFlexOrder ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5');
    const targetQueueName = isValorant ? 'Competitive' : (isFlexOrder ? 'Linh Hoạt' : 'Đơn / Đôi');

    setIsCheckingRank(true);
    try {
      const res = await fetch('/api/games/player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: orderGame,
          server: order.details?.server || (isValorant ? 'ap' : 'VN'),
          name: nameToCheck.trim(),
          queueType: isLeveling ? 'ALL' : (isFlexOrder ? 'FLEX' : 'SOLO_DUO'),
          ...(isLeveling ? { includeMatchDetails: true } : {}),
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(
          sanitizeLookupErrorMessage(data, 'Không thể kiểm tra thông tin người chơi')
        );
      }

      if (data.isMock) {
        const mockMsg = sanitizeLookupErrorMessage(
          { mockReason: data.mockReason },
          'Chưa kết nối API thật'
        );
        toast.warning(`Chế độ giả lập (Mock): ${mockMsg}`);
      }

      // ĐỐI VỚI ĐƠN CÀY CẤP ĐỘ (LEVELING): Đồng bộ Cấp độ thực tế (summonerLevel) từ Riot thay vì Rank
      if (isLeveling) {
        setAvailableLeagues([]);
        setLiveLeagueInfo(null);

        const formattedName = data.gameName ? `${data.gameName}#${data.tagLine}` : nameToCheck.trim();
        const liveLevel = Number(data?.accountLevel ?? data?.summonerLevel ?? 0);
        const updateBody: any = {
          ingame_name: lockedIngame || formattedName,
        };
        if (Number.isFinite(liveLevel) && liveLevel > 0) {
          updateBody.current_level_progress = liveLevel;
          updateBody.level_synced_at = new Date().toISOString();
        }

        const patchRes = await fetch(`/api/orders/${order._id}/details`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updateBody),
        });
        if (!patchRes.ok) {
          const patchErr = await patchRes.json().catch(() => ({}));
          throw new Error(patchErr.message || 'Lỗi khi lưu thông tin Cấp độ vào đơn hàng');
        }

        setOrder((prev: any) => ({
          ...prev,
          details: { ...prev.details, ...updateBody },
        }));

        if (Array.isArray(data.recentMatches) && data.recentMatches.length > 0) {
          setRecentMatches(data.recentMatches);
        }
        if (Array.isArray(data.recentMatchDetails) && data.recentMatchDetails.length > 0) {
          setRecentMatchDetails(data.recentMatchDetails);
        }

        if (liveLevel > 0) {
          toast.success(`Đã đồng bộ Cấp độ từ Riot: Lv. ${liveLevel} (${formattedName})`);
        } else {
          toast.success(`Đã đồng bộ tài khoản ${formattedName} từ Riot.`);
        }

        socket.emit('update_order', {
          room: order._id,
          data: { details: { ...order.details, ...updateBody } },
        });
        if (data.gameName) setIngameName(`${data.gameName}#${data.tagLine}`);
        return;
      }

      // Lọc nghiêm ngặt: Chỉ lấy đúng rank khớp với chế độ của đơn hàng mà khách hàng đã chọn
      const matchedLeagues = Array.isArray(data.leagues)
        ? data.leagues.filter((l: any) => l.queueType === targetQueue)
        : [];

      setAvailableLeagues(matchedLeagues);

      const league = matchedLeagues[0];

      if (league) {
        setLiveLeagueInfo(league);

        const isApexTier = ['MASTER', 'GRANDMASTER', 'CHALLENGER', 'RADIANT'].includes(league.tier?.toUpperCase());
        const tierVi = formatRankDisplayVi(league.tier, orderGame);
        const formattedRank = isApexTier ? tierVi : `${tierVi}${league.rank ? ' ' + league.rank : ''}`;
        const formattedName = data.gameName ? `${data.gameName}#${data.tagLine}` : nameToCheck;
        const rankUnit = isValorant ? 'RR' : 'LP';
        const isPlacements = order?.serviceType === 'PLACEMENTS' || order?.details?.is_placements;

        // Tự động lưu vào DB luôn
        // ĐỐI VỚI ĐƠN PHÂN HẠNG: Không tự động đè current_rank (vì current_rank là Rank Tạm Tính sau từng trận phân hạng)
        const updateBody: any = {
          ingame_name: lockedIngame || formattedName,
        };

        // Bảo toàn mốc khởi điểm ban đầu của đơn hàng
        if (!order.details?.start_rank && (order.snapshot?.initialState?.rankLabel || order.details?.current_rank)) {
          updateBody.start_rank = order.snapshot?.initialState?.rankLabel || order.details?.current_rank;
        }

        if (!isPlacements) {
          updateBody.current_rank = formattedRank;
          updateBody.current_lp = league.leaguePoints ?? 0;
        }

        // Gọi API update details
        const patchRes = await fetch(`/api/orders/${order._id}/details`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updateBody)
        });
        if (!patchRes.ok) {
          const patchErr = await patchRes.json().catch(() => ({}));
          throw new Error(patchErr.message || 'Lỗi khi lưu thông tin Rank vào đơn hàng');
        }

        if (isPlacements) {
          toast.success(`Đã lưu Ingame: ${formattedName}. Rank trên Riot: ${formattedRank} (Tham khảo). Đối với đơn Phân Hạng, vui lòng chỉnh Rank Tạm Tính theo từng trận!`);
        } else {
          toast.success(`Đã cập nhật: ${formattedRank} - ${league.leaguePoints ?? 0} ${rankUnit} (${targetQueueName})`);
        }

        // Cập nhật UI local (để hiển thị ngay lập tức)
        setOrder((prev: any) => ({
          ...prev,
          details: { ...prev.details, ...updateBody }
        }));

        if (Array.isArray(data.recentMatches) && data.recentMatches.length > 0) {
          setRecentMatches(data.recentMatches);
        }
        if (Array.isArray(data.recentMatchDetails) && data.recentMatchDetails.length > 0) {
          setRecentMatchDetails(data.recentMatchDetails);
        }

        // Real-time broadcast
        socket.emit('update_order', { room: order._id, data: { details: { ...order.details, ...updateBody } } });
      } else {
        toast.warning(`Tài khoản chưa có bậc xếp hạng ở chế độ ${targetQueueName}.`);
      }

      // Nếu là Booster đang nhập, update luôn state input cho khớp
      if (data.gameName) setIngameName(`${data.gameName}#${data.tagLine}`);
    } catch (e: any) { toast.error(e.message || 'Lỗi kiểm tra'); }
    finally { setIsCheckingRank(false); }
  };

  const handleFetchRiotMatch = async () => {
    const orderGame = (order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL').toUpperCase();
    const isValorant = orderGame.includes('VAL');

    if (!riotMatchId.trim()) return toast.error(`Vui lòng nhập ID trận đấu (VD: ${isValorant ? 'ba7a9a92-be79-494e-bdad-483131edb85c' : 'VN2_123456'})`);
    setIsFetchingRiot(true);
    try {
      const res = await fetch('/api/games/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: orderGame,
          matchId: riotMatchId.trim(),
          server: order.details?.server || (isValorant ? 'ap' : 'VN'),
          targetName: order.details?.ingame_name || order.details?.account_username || ingameName
        })
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.success === false) {
        throw new Error(
          sanitizeLookupErrorMessage(data, 'Không thể lấy thông tin trận đấu')
        );
      }

      // VALIDATE QUEUE MODE: Kiểm tra khớp chế độ Đơn / Đôi hoặc Linh Hoạt (Bỏ qua cho đơn Cày Cấp Độ)
      const isLevelingFetch = order?.serviceType === 'LEVELING' || Boolean(order?.details?.is_leveling);
      const rawQueue = String(order?.details?.queueType || order?.details?.queue_type || order?.serviceType || '').toUpperCase();
      const isFlexOrder = rawQueue.includes('FLEX') || rawQueue.includes('LINH');
      const isSoloDuoOrder = !isFlexOrder;

      if (!isLevelingFetch && !isValorant && data.match?.info?.queueId !== undefined) {
        const matchQueueId = Number(data.match.info.queueId);
        const actualQueueName = getLolQueueName(matchQueueId);

        if (isSoloDuoOrder && matchQueueId !== 420) {
          setFetchedMatchData(null);
          toast.error(
            `Vui lòng điền đúng ID trận đấu thuộc Chế độ Đơn / Đôi! (Trận đấu ${riotMatchId.trim()} thuộc ${actualQueueName})`,
            { duration: 7000 }
          );
          return;
        }

        if (isFlexOrder && matchQueueId !== 440) {
          setFetchedMatchData(null);
          toast.error(
            `Vui lòng điền đúng ID trận đấu thuộc Chế độ Linh hoạt! (Trận đấu ${riotMatchId.trim()} thuộc ${actualQueueName})`,
            { duration: 7000 }
          );
          return;
        }
      }

      if (!isLevelingFetch && isValorant) {
        const mode = (data.match?.metadata?.mode || data.match?.mode || '').toLowerCase();
        if (mode && mode !== 'competitive') {
          setFetchedMatchData(null);
          toast.error(
            `Vui lòng điền đúng ID trận đấu thuộc Chế độ Xếp Hạng (Competitive)! (Trận đấu này là ${data.match?.metadata?.mode || 'không phải Xếp Hạng'})`,
            { duration: 7000 }
          );
          return;
        }
      }

      const participant = data.participant;
      const leagueInfo = data.leagueInfo;
      setFetchedMatchData(data.match); // Lưu lại full data để gửi khi save

      if (participant) {
        let calculatedLpChange = '';

        // Tự động tính LP Change nếu có dữ liệu League
        if (leagueInfo && leagueInfo.leaguePoints !== undefined && leagueInfo.leaguePoints !== 0) {
          const currentLpInOrder = parseInt(order.details.current_lp || '0');
          const realLp = leagueInfo.leaguePoints;
          const diff = realLp - currentLpInOrder;

          setLiveLeagueInfo(leagueInfo); // Lưu lại để gửi khi submit

          // Chỉ điền nếu chênh lệch hợp lý
          if (Math.abs(diff) < 100) {
            calculatedLpChange = diff.toString();
          }
          toast.info(`Rank hiện tại: ${leagueInfo.tier} ${leagueInfo.rank || ''} - ${realLp} ${isValorant ? 'RR' : 'LP'}`);
        }

        setMatchForm(prev => ({
          ...prev,
          champion: participant.championName || (isValorant ? 'Agent' : 'Champion'),
          result: participant.win ? 'WIN' : 'LOSS',
          lp_change: calculatedLpChange,
          reason: `KDA: ${participant.kills}/${participant.deaths}/${participant.assists}${participant.score ? ` (${participant.score} pts)` : ''}`
        }));
        toast.success(`Đã lấy thông tin trận đấu (${isValorant ? 'Valorant' : 'Riot'})!`);
      } else {
        toast.warning('Không tìm thấy người chơi. Hãy chắc chắn bạn đã cập nhật Tên Ingame đúng.');
      }
    } catch (e: any) { toast.error(e.message || 'Lỗi lấy thông tin trận đấu'); }
    finally { setIsFetchingRiot(false); }
  };


  // Xác định trạng thái đăng nhập của người dùng
  const isLoggedIn = Boolean(
    user ||
    (typeof window !== 'undefined' && localStorage.getItem('token') && localStorage.getItem('user'))
  );

  // Link đích của nút Về danh sách đơn: Nếu chưa đăng nhập -> /login, nếu đã đăng nhập -> theo role
  const getOrdersDestination = () => {
    if (!isLoggedIn) {
      return `/login?redirect=${encodeURIComponent(`/orders/${id}`)}`;
    }
    if (user?.role === 'BOOSTER') return '/booster/my-orders';
    if (user?.role === 'ADMIN') return '/admin/orders';
    return '/orders';
  };

  // HÀM RENDER MÀN HÌNH CHẶN BẢO MẬT TOÀN MÀN HÌNH (FULLSCREEN ACCESS DENIED)
  const renderAccessDeniedScreen = (orderCode?: string) => (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 backdrop-blur-2xl p-4 sm:p-6 overflow-y-auto">
      {/* Ambient Red Glow Effects */}
      <div className="absolute w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute w-[350px] h-[350px] bg-rose-600/5 rounded-full blur-[100px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />

      {/* Main Alert Card */}
      <div className="relative max-w-lg w-full bg-zinc-950/90 border border-red-500/30 rounded-3xl p-6 sm:p-10 text-center shadow-[0_0_60px_rgba(239,68,68,0.18)] overflow-hidden backdrop-blur-3xl animate-in fade-in zoom-in-95 duration-200">
        {/* Neon Glowing Edge */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_15px_#ef4444]" />

        {/* Shield Icon with glowing ring */}
        <div className="relative mx-auto w-20 h-20 sm:w-24 sm:h-24 mb-6 flex items-center justify-center">
          <div className="absolute inset-0 rounded-3xl bg-red-500/20 blur-xl animate-pulse" />
          <div className="relative w-full h-full rounded-3xl bg-gradient-to-br from-red-500/15 via-rose-950/30 to-zinc-950 border border-red-500/40 flex items-center justify-center text-red-400 shadow-inner shadow-red-500/20">
            <ShieldAlert className="w-10 h-10 sm:w-12 sm:h-12 drop-shadow-[0_0_12px_rgba(239,68,68,0.8)]" />
          </div>
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-red-500/10 border border-red-500/25 text-red-400 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />
          <span>BẢO MẬT • TRUY CẬP HẠN CHẾ</span>
        </div>

        {/* Title */}
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Truy Cập Bị Từ Chối
        </h2>

        {/* Order Code */}
        <div className="inline-flex items-center gap-2 mt-3 px-3.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 font-mono">
          <span>Mã đơn hàng:</span>
          <strong className="text-cyan-400 font-bold">#{orderCode || id}</strong>
        </div>

        {/* Explanation */}
        <p className="text-xs sm:text-sm text-zinc-400 mt-4 leading-relaxed max-w-sm mx-auto">
          Bạn không có quyền truy cập hoặc thao tác trên đơn hàng này. Để bảo vệ an toàn tài khoản game và quyền riêng tư, hệ thống chỉ mở quyền cho <strong className="text-zinc-200">Khách tạo đơn</strong> và <strong className="text-zinc-200">Booster phụ trách</strong>.
        </p>

        {/* Action Buttons - Thoáng đãng, không bao giờ bị bó hay gãy dòng */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mt-7">
          <Link
            href={getOrdersDestination()}
            className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 whitespace-nowrap active:scale-95 cursor-pointer"
          >
            {isLoggedIn ? (
              <ArrowLeft size={16} className="shrink-0" />
            ) : (
              <LogIn size={16} className="shrink-0" />
            )}
            <span>{isLoggedIn ? 'Về danh sách đơn của bạn' : 'Đăng nhập tài khoản'}</span>
          </Link>
          <Link
            href="/"
            className="px-6 py-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700/80 font-bold text-sm transition-all flex items-center justify-center gap-2 whitespace-nowrap active:scale-95 cursor-pointer"
          >
            <Home size={16} className="shrink-0" />
            <span>Trang chủ</span>
          </Link>
        </div>
      </div>
    </div>
  );

  // HÀM RENDER MÀN HÌNH ĐƠN HÀNG KHÔNG TỒN TẠI (HIỂN THỊ ĐÈ LÊN TẤT CẢ - FULLSCREEN NOT FOUND)
  const renderOrderNotFoundScreen = () => (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#07090e]/95 backdrop-blur-2xl p-4 sm:p-6 overflow-y-auto">
      {/* Ambient Cyan/Blue Glow Effects */}
      <div className="absolute w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute w-[350px] h-[350px] bg-blue-600/5 rounded-full blur-[100px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />

      {/* Main Alert Card */}
      <div className="relative max-w-lg w-full bg-zinc-950/90 border border-zinc-800/80 rounded-3xl p-6 sm:p-10 text-center shadow-[0_0_60px_rgba(6,182,212,0.12)] overflow-hidden backdrop-blur-3xl animate-in fade-in zoom-in-95 duration-200">
        {/* Neon Glowing Edge */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent shadow-[0_0_15px_#06b6d4]" />

        {/* Package Icon with glowing ring */}
        <div className="relative mx-auto w-20 h-20 sm:w-24 sm:h-24 mb-6 flex items-center justify-center">
          <div className="absolute inset-0 rounded-3xl bg-cyan-500/20 blur-xl animate-pulse" />
          <div className="relative w-full h-full rounded-3xl bg-gradient-to-br from-cyan-500/15 via-blue-950/30 to-zinc-950 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-inner shadow-cyan-500/20">
            <PackageX className="w-10 h-10 sm:w-12 sm:h-12 drop-shadow-[0_0_12px_rgba(6,182,212,0.8)]" />
          </div>
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
          <span>THÔNG BÁO HỆ THỐNG • 404 NOT FOUND</span>
        </div>

        {/* Title */}
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Không Tìm Thấy Đơn Hàng
        </h2>

        {/* Order Code */}
        <div className="inline-flex items-center gap-2 mt-3 px-3.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 font-mono">
          <span>Mã tra cứu:</span>
          <strong className="text-cyan-400 font-bold">#{id}</strong>
        </div>

        {/* Explanation */}
        <p className="text-xs sm:text-sm text-zinc-400 mt-4 leading-relaxed max-w-sm mx-auto">
          Đơn hàng không tồn tại hoặc đã bị xóa khỏi hệ thống. Vui lòng kiểm tra lại đường dẫn liên kết hoặc tra cứu trong danh sách đơn hàng của bạn.
        </p>

        {/* Action Buttons - Thiết kế rộng rãi, thoáng đãng, sang trọng */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mt-7">
          <Link
            href={getOrdersDestination()}
            className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 whitespace-nowrap active:scale-95 cursor-pointer"
          >
            {isLoggedIn ? (
              <ArrowLeft size={16} className="shrink-0" />
            ) : (
              <LogIn size={16} className="shrink-0" />
            )}
            <span>{isLoggedIn ? 'Về danh sách đơn của bạn' : 'Đăng nhập tài khoản'}</span>
          </Link>
          <Link
            href="/"
            className="px-6 py-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700/80 font-bold text-sm transition-all flex items-center justify-center gap-2 whitespace-nowrap active:scale-95 cursor-pointer"
          >
            <Home size={16} className="shrink-0" />
            <span>Trang chủ</span>
          </Link>
        </div>
      </div>
    </div>
  );

  if (loading) return <BarLoader className="py-24" />;

  // MÀN HÌNH CHẶN TRUY CẬP KHI KHÔNG CÓ QUYỀN
  if (accessDenied) {
    return renderAccessDeniedScreen(id);
  }

  // MÀN HÌNH ĐƠN HÀNG KHÔNG TỒN TẠI (HIỂN THỊ ĐÈ LÊN TRÊN TẤT CẢ)
  if (!order) {
    return renderOrderNotFoundScreen();
  }

  // --- KIỂM TRA PHÂN QUYỀN CHÍNH XÁC THEO TỪNG ĐƠN HÀNG ---
  const currentUserId = String(user?._id || user?.userId || user?.id || '');
  const orderBoosterId = String(order?.boosterId?._id || order?.boosterId || '');
  const orderCustomerId = String(order?.customerId?._id || order?.customerId || '');
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'STAFF';

  // Xác định chính xác người dùng hiện tại có phải là người trong đơn này không
  const isAssignedBooster = Boolean(currentUserId && orderBoosterId && currentUserId === orderBoosterId);
  const isOrderCustomer = Boolean(currentUserId && orderCustomerId && currentUserId === orderCustomerId);

  // Người có quyền tham gia đơn hàng: Khách tạo đơn, Booster được giao, hoặc Admin/Staff
  const isParticipant = isAssignedBooster || isOrderCustomer || isAdmin;

  // Nếu người dùng KHÔNG thuộc đơn hàng này: Chặn ngay lập tức toàn màn hình
  if (!isParticipant) {
    return renderAccessDeniedScreen(order.orderCode || id);
  }

  // Quyền thao tác nghiệp vụ: Chỉ gán true khi đúng người
  const isBooster = isAssignedBooster || isAdmin;
  const isCustomer = isOrderCustomer || isAdmin;
  const partner = isCustomer ? order.boosterId : order.customerId;

  // Kiểm tra giới hạn 7 ngày đánh giá & 24 giờ khiếu nại sau khi đơn hoàn thành
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
  const completedEntry = Array.isArray(order.timeline)
    ? [...order.timeline].reverse().find((t: any) => t.status === 'COMPLETED')
    : null;
  const completedTimeMs =
    order.status === 'COMPLETED'
      ? new Date(order.completedAt || completedEntry?.timestamp || order.updatedAt).getTime()
      : null;
  const disputeDeadline = order?.payment?.booster_hold_until
    ? new Date(order.payment.booster_hold_until)
    : completedTimeMs
    ? new Date(completedTimeMs + TWENTY_FOUR_HOURS_MS)
    : null;
  const disputeRemainingMs = disputeDeadline ? Math.max(0, disputeDeadline.getTime() - currentTime) : 0;
  const isDisputeExpired =
    isCustomer &&
    order.status === 'COMPLETED' &&
    completedTimeMs !== null &&
    disputeRemainingMs <= 0;

  const disputeResolution = String(order.dispute?.resolution || '').toUpperCase();
  const disputeStatus = String(order.dispute?.status || '').toUpperCase();
  const isDisputeFinalizedByAdmin =
    order.status === 'COMPLETED' &&
    (disputeResolution === 'ADMIN_PAY_BOOSTER' ||
      (!disputeResolution && disputeStatus === 'REJECTED' && Boolean(order.payment?.booster_released)));
  const isRatingExpired = order.status === 'COMPLETED' && (new Date().getTime() - new Date(order.updatedAt).getTime() > SEVEN_DAYS_MS);
  const canRate =
    isCustomer &&
    !isAdmin &&
    order.status === 'COMPLETED' &&
    !order.rating?.stars &&
    !isRatingExpired &&
    !isDisputeFinalizedByAdmin;

  return (
    <div className="w-full text-white font-sans">
      <div className="w-full">
        <div className="mb-4">
          <Link
            href={getOrdersDestination()}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors"
          >
            {isLoggedIn ? (
              <ArrowLeft className="w-4 h-4" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            <span>{isLoggedIn ? 'Quay lại danh sách đơn hàng' : 'Đăng nhập tài khoản'}</span>
          </Link>
        </div>

        {/* Left Column: Order Info */}
        <div className="space-y-6">
          {/* Status Card */}
          <div className="bg-zinc-900/80 backdrop-blur-md border border-zinc-800 rounded-2xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

            {(() => {
              const gameCode = order.snapshot?.gameCode || order.details?.game || 'LOL';
              const gameMeta = getGameMeta(gameCode);
              const serviceName = formatServiceName(
                order.serviceType || order.snapshot?.serviceSlug,
                order.details
              );

              const totalAmt = Number(order?.pricing?.total_amount || 0);
              const depositAmt = Number(order?.pricing?.deposit_amount || 0);
              const isFinalPaid = Boolean(
                order?.payment?.final_paid || (totalAmt > 0 && depositAmt >= totalAmt)
              );
              const isAwaitingRemainingPayment =
                order?.status === 'IN_PROGRESS' &&
                !isFinalPaid &&
                Boolean(
                  order?.details?.booster_completion_reported ||
                    order?.pricing?.settlement_status === 'CUSTOMER_OWES'
                );

              return (
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 relative z-10">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <GameLogo game={gameCode} size="lg" className="mt-0.5 shadow-lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span
                          className="px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider border shadow-sm"
                          style={{
                            backgroundColor: `${gameMeta.accentColor}15`,
                            color: gameMeta.accentColor,
                            borderColor: `${gameMeta.accentColor}40`,
                          }}
                        >
                          {gameMeta.shortName}
                        </span>
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <span className="text-zinc-500 text-xs font-mono">ORDER CODE</span>
                          <span className="bg-zinc-800 text-cyan-300 text-xs px-2.5 py-0.5 rounded font-mono font-bold border border-zinc-700">
                            #{order.orderCode || order._id.slice(-6).toUpperCase()}
                          </span>
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
                        {serviceName}
                      </h2>
                      <p className="text-xs text-zinc-400 flex items-center gap-x-3 gap-y-1 mt-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <Clock size={12} className="shrink-0" /> {new Date(order.createdAt).toLocaleString('vi-VN')}
                        </span>
                        {order.details?.server && (
                          <span className="whitespace-nowrap">
                            Máy chủ: <strong className="text-zinc-300">{order.details.server}</strong>
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <OrderStatusBadge
                    status={order.status}
                    hasBooster={Boolean(order?.boosterId)}
                    awaitingRemainingPayment={isAwaitingRemainingPayment}
                    serviceType={order.serviceType}
                  />
                </div>
              );
            })()}

            {/* Rank Mismatch Card (Hiển thị khi RANK_MISMATCH hoặc khi DISPUTED do khiếu nại sai lệch rank) */}
            {(order.status === 'RANK_MISMATCH' || (order.status === 'DISPUTED' && Boolean(order.mismatch_info))) && (
              <RankMismatchCard
                order={order}
                isCustomer={isCustomer}
                isBooster={isBooster}
                onRefresh={fetchOrder}
              />
            )}

            {/* Banner Chờ Báo Giá / Duyệt Báo Giá (AOV Top Tướng) */}
            {order.status === 'AWAITING_QUOTE' && (
              order.details?.quote_revision_requested ? (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                      <span>Booster yêu cầu kiểm tra &amp; chỉnh sửa thông số</span>
                    </div>
                    <p className="text-xs text-zinc-200">
                      Booster <strong>@{order.details.quote_revision_by || 'Booster'}</strong> phản hồi:{' '}
                      <span className="italic text-amber-200">&ldquo;{order.details.quote_revision_reason}&rdquo;</span>
                    </p>
                  </div>
                  {isCustomer && (
                    <button
                      type="button"
                      onClick={() => setIsEditQuoteModalOpen(true)}
                      className="px-4 py-2.5 min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>Chỉnh sửa thông số</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-cyan-300 flex items-center gap-2">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>Đang chờ Booster báo giá</span>
                    </div>
                    <p className="text-xs text-zinc-300">
                      Yêu cầu cày Top tướng của bạn đã được đưa lên Sàn việc làm. Ngay khi Booster gửi báo giá, bạn sẽ thấy mức giá và mã QR thanh toán tại đây.
                    </p>
                  </div>
                  {isCustomer && (
                    <button
                      type="button"
                      onClick={() => setIsEditQuoteModalOpen(true)}
                      className="px-3.5 py-2 min-h-[40px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-cyan-500/30 text-cyan-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>Sửa thông số</span>
                    </button>
                  )}
                </div>
              )
            )}

            {order.status === 'QUOTE_SUBMITTED' && (() => {
              const quotedAtMs = order.pricing?.quoted_at
                ? new Date(order.pricing.quoted_at).getTime()
                : new Date(order.updatedAt || order.createdAt || Date.now()).getTime();
              const expiresAtMs = order.pricing?.quote_expires_at
                ? new Date(order.pricing.quote_expires_at).getTime()
                : quotedAtMs + 24 * 3600 * 1000;
              const remainingMs = Math.max(0, expiresAtMs - Date.now());
              const remHours = Math.floor(remainingMs / 3600000);
              const remMins = Math.floor((remainingMs % 3600000) / 60000);
              const expiryDisplay = new Date(expiresAtMs).toLocaleString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
                day: '2-digit',
                month: '2-digit',
              });

              return (
              <div className="rounded-2xl border border-amber-500/35 bg-gradient-to-r from-amber-500/15 via-zinc-900/90 to-zinc-950 p-4 sm:p-5 mb-4 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-sm sm:text-base font-extrabold text-amber-300">
                        {isCustomer
                          ? 'Booster đã gửi báo giá — Vui lòng xác nhận'
                          : 'Đã gửi báo giá — Chờ Khách hàng xác nhận & thanh toán'}
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[11px] font-bold text-amber-200 whitespace-nowrap">
                        <Clock size={12} className="shrink-0" />
                        {remainingMs > 0
                          ? `Hết hạn sau ${remHours}g ${remMins}p (${expiryDisplay})`
                          : 'Sắp tự động đóng do quá hạn'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-300">
                      <span>
                        Giá Booster báo:{' '}
                        <strong className="font-mono text-white">
                          {Number(order.pricing?.booster_order_value || 0).toLocaleString('vi-VN')} đ
                        </strong>
                      </span>
                      <span>
                        Phí sàn ({Number(order.pricing?.platform_fee_percent || 0)}%):{' '}
                        <strong className="font-mono text-cyan-300">
                          +{Number(order.pricing?.service_fee || 0).toLocaleString('vi-VN')} đ
                        </strong>
                      </span>
                      <span>
                        Tổng thanh toán:{' '}
                        <strong className="font-mono text-emerald-400 text-sm">
                          {Number(order.pricing?.total_amount || 0).toLocaleString('vi-VN')} đ
                        </strong>
                      </span>
                    </div>
                  </div>

                  {isCustomer && (
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsRejectQuoteModalOpen(true)}
                        className="px-4 py-2.5 min-h-[42px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold cursor-pointer"
                      >
                        Từ chối báo giá
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsDirectPaymentModalOpen(true)}
                        className="px-4 py-2.5 min-h-[42px] rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-600/25 cursor-pointer"
                      >
                        Đồng ý &amp; Thanh toán (VietQR)
                      </button>
                    </div>
                  )}

                  {isBooster && !isCustomer && (
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsWithdrawQuoteModalOpen(true)}
                        className="px-4 py-2.5 min-h-[42px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold cursor-pointer"
                      >
                        Thu hồi báo giá
                      </button>
                    </div>
                  )}
                </div>

                {(order.details?.proposed_target_badge || order.details?.quote_note) && (
                  <div className="p-3 rounded-xl bg-zinc-950/80 border border-amber-500/30 space-y-2 text-xs">
                    {order.details?.proposed_target_badge && (
                      <div className="flex flex-wrap items-center gap-2 text-amber-200">
                        <span className="font-bold text-amber-400">Booster đề xuất đổi Cục Top:</span>
                        <span className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-400 line-through">
                          {order.details?.target_badge_label || order.details?.target_badge}
                        </span>
                        <ArrowRight size={13} className="text-amber-400 shrink-0" />
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/40 font-extrabold text-amber-300">
                          {order.details?.proposed_target_badge_image && (
                            <img
                              src={order.details.proposed_target_badge_image}
                              alt={order.details.proposed_target_badge_label || ''}
                              className="w-4 h-4 object-contain"
                            />
                          )}
                          {order.details?.proposed_target_badge_label || order.details?.proposed_target_badge}
                        </span>
                      </div>
                    )}
                    {order.details?.quote_note && (
                      <div className="text-zinc-300">
                        <span className="font-semibold text-zinc-400">Ghi chú từ Booster: </span>
                        <span className="italic">&ldquo;{order.details.quote_note}&rdquo;</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
              );
            })()}

            {/* Order Settlement & Escrow Banner (Quyết toán nốt tiền khi Booster báo hoàn thành) */}
            <OrderSettlementBanner
              order={order}
              isCustomer={isCustomer}
              isBooster={isBooster}
              walletBalance={user?.wallet_balance || 0}
              financeV2Enabled={financeV2Enabled}
              onRefresh={fetchOrder}
              onOpenDepositModal={(missing) => {
                setDepositMissingAmount(missing);
                setIsDepositModalOpen(true);
              }}
              onOpenDirectPaymentModal={() => setIsDirectPaymentModalOpen(true)}
            />

            <OrderDisputeBanner
              order={order}
              isCustomer={isCustomer}
              isBooster={isBooster}
              isAdmin={isAdmin}
              disputeDeadline={disputeDeadline}
              disputeRemainingMs={disputeRemainingMs}
              formatDisputeCountdown={formatDisputeCountdown}
              isDisputeExpired={isDisputeExpired}
              canRate={canRate}
              isRatingExpired={isRatingExpired}
              onOpenEditAccount={() => setIsEditAccountModalOpen(true)}
              onOpenCancelModal={() => setIsCancelModalOpen(true)}
              onOpenDisputeModal={() => setIsDisputeModalOpen(true)}
              onOpenRatingModal={() => setIsRatingModalOpen(true)}
              onOpenRankMismatchModal={
                isApiVerifiedGame(order)
                  ? undefined
                  : () => setIsRankMismatchModalOpen(true)
              }
              onUpdateStatus={handleUpdateStatus}
              onWithdrawDispute={handleWithdrawDispute}
              isWithdrawingDispute={isWithdrawingDispute}
              onJumpToAccountCard={handleJumpToAccountCard}
              onOpenTransferModal={() => setIsTransferModalOpen(true)}
            />
          </div>

          {/* TABS: Info vs Progress */}
          <div
            id="order-tabs-container"
            className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-x-clip shadow-lg scroll-mt-24"
          >
            <div className="flex border-b border-zinc-800 rounded-t-2xl overflow-hidden">
              <button
                onClick={() => setActiveTab('INFO')}
                className={`flex-1 px-2 py-3.5 sm:py-4 text-xs sm:text-sm font-bold transition-all border-b-2 ${
                  activeTab === 'INFO'
                    ? 'bg-zinc-800/50 text-white border-blue-500'
                    : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-800/30'
                }`}
              >
                {order.serviceType === 'COACHING' || order.details?.is_coaching
                  ? 'Thông tin & Lịch buổi Coaching'
                  : 'Thông tin đơn hàng'}
              </button>
              {!(
                order.serviceType === 'COACHING' ||
                order.details?.is_coaching ||
                order.status === 'AWAITING_QUOTE' ||
                order.status === 'QUOTE_SUBMITTED' ||
                order.status === 'QUOTE_REJECTED'
              ) && (
                <button
                  onClick={() => setActiveTab('PROGRESS')}
                  className={`flex-1 px-2 py-3.5 sm:py-4 text-xs sm:text-sm font-bold transition-all border-b-2 ${
                    activeTab === 'PROGRESS'
                      ? 'bg-zinc-800/50 text-white border-blue-500'
                      : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-800/30'
                  }`}
                >
                  Tiến độ &amp; Trận đấu
                </button>
              )}
            </div>

            <div className="p-2.5 sm:p-6 pb-16 sm:pb-6">
              {activeTab === 'INFO' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
                  {/* Cột trái: Hồ sơ Game & Lộ trình cày, Tài khoản Game, Dịch vụ & Tùy chọn */}
                  <div className="lg:col-span-7 space-y-4 sm:space-y-6 min-w-0">
                    <OrderGameProgressCard
                      order={order}
                      liveLeagueInfo={liveLeagueInfo}
                      isBooster={isBooster}
                      ingameName={ingameName}
                      setIngameName={setIngameName}
                      handleCheckAndSaveRank={handleCheckAndSaveRank}
                      isCheckingRank={isCheckingRank}
                      availableLeagues={availableLeagues}
                      applySelectedLeague={applySelectedLeague}
                    />

                    <OrderAccountCard
                      order={order}
                      isCustomer={isCustomer}
                      showPassword={showPassword}
                      setShowPassword={setShowPassword}
                      onOpenEditAccount={() => setIsEditAccountModalOpen(true)}
                      isHighlighted={highlightAccountCard}
                      accountUpdatedAt={order.status === 'DISPUTED' ? order.dispute?.customerUpdatedAccountAt : null}
                    />

                    <OrderServiceCard
                      order={order}
                      isBooster={isBooster}
                      isCustomer={isCustomer}
                      onPayRemaining={handleOpenPayModal}
                      onRefund={handleOpenRefundModal}
                      vodLink={vodLink}
                      setVodLink={setVodLink}
                      onUpdateVodLink={handleUpdateVodLink}
                      isUpdatingVod={isUpdatingVod}
                    />
                  </div>

                  {/* Cột phải: Thông tin Booster & Chi tiết Tài chính / Ký quỹ Escrow */}
                  <div className="lg:col-span-5 space-y-4 sm:space-y-6 min-w-0 lg:sticky lg:top-24 lg:border-l lg:border-zinc-800/80 lg:pl-6">
                    <OrderBoosterCard
                      order={order}
                      isBooster={isBooster}
                      isCustomer={isCustomer}
                      boosterProfile={boosterProfile}
                      boosterGamesWithServices={boosterGamesWithServices}
                      collapsedGames={collapsedGames}
                      toggleGameCollapse={toggleGameCollapse}
                    />

                    <OrderPaymentCard
                      order={order}
                      isBooster={isBooster}
                      transactions={transactions}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <OrderMatchHistoryList
                    order={order}
                    isBooster={isBooster}
                    dDragonVersion={dDragonVersion}
                    loadingDetailMatchId={loadingDetailMatchId}
                    onViewMatchDetail={handleViewMatchDetail}
                    onEditMatch={handleEditMatch}
                    onPromptDeleteMatch={handlePromptDeleteMatch}
                    onDeleteAllMatches={handleDeleteAllMatches}
                    onOpenBatchModal={() => setIsBatchModalOpen(true)}
                    onQuickAddAovMatches={handleQuickAddAovMatches}
                    isQuickAddingAov={isQuickAddingAov}
                    onOpenAddMatchModal={() => {
                      const g = String(
                        order?.snapshot?.gameCode || order?.details?.game || ''
                      ).toUpperCase();
                      const isAovOrder =
                        g === 'AOV' || g.includes('LIENQUAN') || g.includes('LQM');
                      const isLevelingOrder =
                        order?.serviceType === 'LEVELING' || Boolean(order?.details?.is_leveling);
                      setMatchForm({
                        mode: isAovOrder
                          ? 'Đấu Hạng Liên Quân'
                          : isLevelingOrder
                            ? 'Đấu Thường / ARAM / Máy'
                            : 'Rank Đơn/Đôi',
                        champion: '',
                        result: 'WIN',
                        lp_change: isAovOrder ? '1' : isLevelingOrder ? '0' : '',
                        reason: '',
                      });
                      setEditingMatchId(null);
                      setIsMatchModalOpen(true);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Chat Window */}
      {order.boosterId && (
        <ChatWindow
          orderId={order.orderCode || order._id}
          currentUser={user}
          partner={partner}
          orderRole={
            (order.customerId?._id || order.customerId) === user?._id
              ? 'CUSTOMER'
              : (order.boosterId?._id || order.boosterId) === user?._id
              ? 'BOOSTER'
              : user?.role === 'ADMIN' || user?.role === 'STAFF'
              ? 'ADMIN'
              : undefined
          }
          orderContext={{
            serviceType: order.serviceType,
            details: order.details,
          }}
          trigger="side"
        />
      )}

      {/* Cancel Order Modal */}
      <CancelOrderModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        order={order}
        cancelReason={cancelReason}
        setCancelReason={setCancelReason}
        isSubmittingCancel={isSubmittingCancel}
        financeV2Enabled={financeV2Enabled}
        defaultBankInfo={user?.profile?.bank_info}
        onConfirmCancel={handleCancelOrder}
      />

      {/* Edit Account Modal */}
      <EditAccountModal
        isOpen={isEditAccountModalOpen}
        onClose={() => setIsEditAccountModalOpen(false)}
        game={order?.details?.game || order?.service_id?.game}
        form={editAccountForm}
        setForm={setEditAccountForm}
        onOpenServerModal={() => setIsServerModalOpen(true)}
        isSubmitting={isSubmittingEditAccount}
        onSave={handleSaveAccount}
      />

      {/* Modal Chọn Server */}
      <ServerSelectModal
        isOpen={isServerModalOpen}
        onClose={() => setIsServerModalOpen(false)}
        game={order?.details?.game || order?.service_id?.game}
        selectedServer={editAccountForm.server}
        onSelectServer={(code: string) => setEditAccountForm((prev) => ({ ...prev, server: code }))}
      />

      {/* Unified Settlement Modal */}
      <SettlementModal
        isOpen={isSettlementModalOpen}
        onClose={() => setIsSettlementModalOpen(false)}
        mode={settlementMode}
        amount={settleAmount}
        walletBalance={user?.wallet_balance || 0}
        onConfirm={handleConfirmSettlement}
        isLoading={isProcessingSettlement}
      />

      {/* Rating Modal */}
      <RatingModal
        isOpen={isRatingModalOpen}
        onClose={() => setIsRatingModalOpen(false)}
        orderId={order._id}
        onSuccess={() => window.location.reload()}
      />

      {/* Deposit Modal nạp thêm ví khi thanh toán quyết toán thiếu số dư */}
      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        initialAmount={depositMissingAmount}
        user={user}
        onSuccess={(newBalance) => {
          setUser((prev: any) => ({ ...prev, wallet_balance: newBalance }));
          setIsDepositModalOpen(false);
          fetchOrder();
        }}
      />

      {/* Modal quét QR thanh toán trực tiếp phần còn lại (Model B) */}
      <OrderDirectCheckoutModal
        open={isDirectPaymentModalOpen}
        onOpenChange={setIsDirectPaymentModalOpen}
        orderId={order._id}
        orderCode={order.orderCode}
        onPaid={() => {
          setIsDirectPaymentModalOpen(false);
          fetchOrder();
        }}
      />

      <ConfirmModal
        isOpen={isRejectQuoteModalOpen}
        onClose={() => !isRejectingQuote && setIsRejectQuoteModalOpen(false)}
        onConfirm={handleRejectQuote}
        title="Từ chối báo giá này?"
        description="Nếu từ chối, yêu cầu báo giá này sẽ bị đóng và ẩn khỏi danh sách của bạn lẫn Booster. Bạn có thể đặt lại yêu cầu mới ngay sau đó."
        confirmText="Xác nhận từ chối"
        cancelText="Quay lại"
        isLoading={isRejectingQuote}
        variant="warning"
      />

      <ConfirmModal
        isOpen={isWithdrawQuoteModalOpen}
        onClose={() => !isWithdrawingQuote && setIsWithdrawQuoteModalOpen(false)}
        onConfirm={handleWithdrawQuote}
        title="Thu hồi báo giá này?"
        description="Báo giá bạn đã gửi sẽ được hủy và đơn hàng sẽ quay lại Sàn việc làm để nhận báo giá mới. Khách hàng sẽ nhận được thông báo."
        confirmText="Xác nhận thu hồi"
        cancelText="Quay lại"
        isLoading={isWithdrawingQuote}
        variant="warning"
      />

      <TransferOrderModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        orderId={order._id}
        orderCode={order.orderCode}
        orderStatus={order.status}
        onSuccess={() => {
          window.location.href = '/booster/jobs';
        }}
      />

      {/* Status Confirm Modal */}
      <StatusConfirmModal
        statusModal={statusModal}
        setStatusModal={setStatusModal}
        order={order}
        onConfirm={executeStatusUpdate}
      />

      {/* Delete Match Modal */}
      <DeleteMatchModal
        deleteMatchModal={deleteMatchModal}
        setDeleteMatchModal={setDeleteMatchModal}
        onConfirmDelete={handleConfirmDeleteMatch}
      />

      {/* Batch Match Modal */}
      <BatchMatchModal
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        order={order}
        recentMatches={recentMatches}
        recentMatchDetails={recentMatchDetails}
        batchInputText={batchInputText}
        onParseBatchText={handleParseBatchText}
        parsedBatchMatches={parsedBatchMatches}
        setParsedBatchMatches={setParsedBatchMatches}
        isFetchingRiotBatch={isFetchingRiotBatch}
        onAutoFetchRiotForBatch={handleAutoFetchRiotForBatch}
        isSubmittingBatch={isSubmittingBatch}
        onSaveBatchMatches={handleSaveBatchMatches}
      />

      {/* Dispute Modal */}
      <DisputeModal
        isOpen={isDisputeModalOpen}
        onClose={() => setIsDisputeModalOpen(false)}
        disputeReason={disputeReason}
        setDisputeReason={setDisputeReason}
        disputeCategory={disputeCategory}
        setDisputeCategory={setDisputeCategory}
        isSubmittingDispute={isSubmittingDispute}
        onConfirmDispute={handleDispute}
        isBooster={isBooster}
        isCoaching={order?.serviceType === 'COACHING' || Boolean(order?.details?.is_coaching)}
      />

      {/* Match Form Modal */}
      <MatchFormModal
        isOpen={isMatchModalOpen}
        onClose={handleCancelEdit}
        editingMatchId={editingMatchId}
        order={order}
        riotMatchId={riotMatchId}
        setRiotMatchId={setRiotMatchId}
        isFetchingRiot={isFetchingRiot}
        onFetchRiotMatch={handleFetchRiotMatch}
        recentMatches={recentMatches}
        recentMatchDetails={recentMatchDetails}
        onRefreshRecentMatches={fetchRecentMatchesForOrder}
        matchForm={matchForm}
        setMatchForm={setMatchForm}
        isAddingMatch={isAddingMatch}
        onSaveMatch={handleSaveMatch}
        onQuickAddAovMatches={handleQuickAddAovMatches}
        onSaveAovCustomMatches={handleSaveAovCustomMatches}
        isQuickAddingAov={isQuickAddingAov}
        onBatchSaveMatches={handleSaveSelectedRiotMatches}
        isSubmittingBatch={isSubmittingBatch}
      />

      {/* Match Detail Modal */}
      <MatchDetailModal
        selectedMatchDetail={selectedMatchDetail}
        isLoading={Boolean(loadingDetailMatchId)}
        onClose={() => {
          setSelectedMatchDetail(null);
          setLoadingDetailMatchId(null);
        }}
        order={order}
        dDragonVersion={dDragonVersion}
      />

      {/* Report Rank Mismatch Modal (Chỉ áp dụng cho game chưa có API check rank tự động như Liên Quân Mobile) */}
      {!isApiVerifiedGame(order) && (
        <ReportRankMismatchModal
          orderId={order._id}
          declaredRank={
            order.details?.current_rank ||
            order.details?.currentRank ||
            order.snapshot?.initialState?.rankId ||
            order.details?.rank_start
          }
          targetRank={
            order.details?.desired_rank ||
            order.details?.desiredRank ||
            order.snapshot?.targetState?.rankId ||
            order.details?.rank_target
          }
          serviceType={order.serviceType}
          game={order.details?.game || order.snapshot?.gameCode || order.service_id?.game}
          orderTotal={order.pricing?.total_amount}
          depositAmount={order.pricing?.deposit_amount}
          isOpen={isRankMismatchModalOpen}
          onClose={() => setIsRankMismatchModalOpen(false)}
          onSuccess={fetchOrder}
        />
      )}
      {order && isCustomer && order.status === 'AWAITING_QUOTE' && (
        <EditQuoteDetailsModal
          isOpen={isEditQuoteModalOpen}
          onClose={() => setIsEditQuoteModalOpen(false)}
          order={order}
          onSuccess={fetchOrder}
        />
      )}
    </div>
  );
}
