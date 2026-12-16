import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Star,
  Shield,
  TrendingUp,
  Trophy,
  Target,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Flame,
  Lock,
  MessageSquare,
  Clock,
  Zap,
  Tag,
} from 'lucide-react';
import SparklineChart from '@/components/SparklineChart';
import BoosterReviewList from '@/components/BoosterReviewList';
import RelatedBoosters from '@/components/RelatedBoosters';
import BackButton from '@/components/BackButton';
import ShareProfileButton from '@/components/ShareProfileButton';
import BoosterServicesList, { ServiceItem } from '@/components/BoosterServicesList';
import BoosterGameSelectorModal from '@/components/BoosterGameSelectorModal';
import BoosterProfileHeaderActions from '@/components/BoosterProfileHeaderActions';
import BoosterProfileRightSection from '@/components/BoosterProfileRightSection';
import BoosterRankShowcase from '@/components/BoosterRankShowcase';
import BoosterSpecialtyCard from '@/components/BoosterSpecialtyCard';
import BoosterAvatar from '@/components/BoosterAvatar';
import UserBadge from '@/components/UserBadge';
import { API_BASE_URL } from '@/lib/api';
import { getBoosterWorkingScheduleText } from '@/lib/booster-helpers';
import { getLatestDDragonVersion } from '@/lib/ddragon';

type Props = {
  params: Promise<{ username: string }>;
};

async function getBooster(username: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/boosters/${encodeURIComponent(username)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const data = await getBooster(username);
  if (!data?.user) return { title: 'Booster Not Found' };

  const { user, boosterData } = data;
  const rating = typeof boosterData?.rating === 'number' && boosterData.rating > 0 ? boosterData.rating : 0;
  const completedOrders = boosterData?.completed_orders || 0;

  const statsText = rating > 0
    ? `⭐ ${rating.toFixed(1)} (${completedOrders} đơn)`
    : `⭐ 0/0 (${completedOrders} đơn)`;

  const ogImage = user.profile?.avatar && user.profile.avatar.trim() ? user.profile.avatar : '/og-image.png';

  return {
    title: `${user.username} ${statsText} - Booster Chuyên Nghiệp | LeoRank`,
    description:
      boosterData?.bio ||
      `Thuê ${user.username} cày thuê LMHT uy tín, giá rẻ, tốc độ cao. Xem bảng giá và đánh giá chi tiết trên LeoRank.`,
    alternates: {
      canonical: `/b/${user.username}`,
    },
    openGraph: {
      title: `Thuê Booster ${user.username} ${statsText} | LeoRank`,
      description: boosterData?.bio || `Xem hồ sơ, bảng giá và đánh giá của ${user.username}. Đội ngũ Booster rank Thách Đấu uy tín số 1 Việt Nam.`,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `Hồ sơ Booster ${user.username} - LeoRank`,
        },
      ],
      type: 'profile',
    },
    twitter: {
      card: 'summary_large_image',
      title: `Thuê Booster ${user.username} ${statsText} | LeoRank`,
      description: boosterData?.bio || `Xem hồ sơ và bảng giá của Booster ${user.username} trên LeoRank.`,
      images: [ogImage],
    },
  };
}

// Service Catalog Definition for LoL
interface ServiceRegistryEntry {
  name: string;
  gameTag: string;
  category: 'RANK' | 'OTHER';
  desc: string;
  href: (username: string) => string;
  iconName: string;
  badgeBg: string;
  cardBg: string;
}

const SERVICE_REGISTRY: Record<string, ServiceRegistryEntry> = {
  RANK_BOOST: {
    name: 'Cày Rank / Elo Siêu Tốc',
    gameTag: 'LMHT / LoL',
    category: 'RANK',
    desc: 'Leo rank Sắt đến Cao Thủ, Thách Đấu với tỉ lệ thắng cao & nhanh chóng.',
    href: (u) => `/services/lol/rank-boost?booster=@${u}`,
    iconName: 'Trophy',
    cardBg: 'hover:border-amber-500/50 hover:bg-amber-500/5',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
  RANK: {
    name: 'Cày Rank / Elo Siêu Tốc',
    gameTag: 'LMHT / LoL',
    category: 'RANK',
    desc: 'Leo rank Sắt đến Cao Thủ, Thách Đấu với tỉ lệ thắng cao & nhanh chóng.',
    href: (u) => `/services/lol/rank-boost?booster=@${u}`,
    iconName: 'Trophy',
    cardBg: 'hover:border-amber-500/50 hover:bg-amber-500/5',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
  PLACEMENTS: {
    name: 'Phân Hạng Đầu Mùa (5 Trận)',
    gameTag: 'LMHT / LoL',
    category: 'RANK',
    desc: 'Đảm bảo kết quả 5 trận phân hạng cao nhất để khởi đầu mùa giải tối ưu.',
    href: (u) => `/services/lol/placements?booster=@${u}`,
    iconName: 'Swords',
    cardBg: 'hover:border-blue-500/50 hover:bg-blue-500/5',
    badgeBg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  },
  PLACEMENT: {
    name: 'Phân Hạng Đầu Mùa (5 Trận)',
    gameTag: 'LMHT / LoL',
    category: 'RANK',
    desc: 'Đảm bảo kết quả 5 trận phân hạng cao nhất để khởi đầu mùa giải tối ưu.',
    href: (u) => `/services/lol/placements?booster=@${u}`,
    iconName: 'Swords',
    cardBg: 'hover:border-blue-500/50 hover:bg-blue-500/5',
    badgeBg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  },
  PROMOTION: {
    name: 'Chuỗi Thăng Hạng',
    gameTag: 'LMHT / LoL',
    category: 'RANK',
    desc: 'Vượt chuỗi thăng hạng BO3/BO5 an toàn và nhanh gọn mà không rớt bậc.',
    href: (u) => `/services/lol/promotion?booster=@${u}`,
    iconName: 'TrendingUp',
    cardBg: 'hover:border-emerald-500/50 hover:bg-emerald-500/5',
    badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  },
  NET_WINS: {
    name: 'Cày Trận Thắng (Net Wins)',
    gameTag: 'LMHT / LoL',
    category: 'RANK',
    desc: 'Đảm bảo số trận thắng ròng, tăng điểm LP và cải thiện hệ số MMR.',
    href: (u) => `/services/lol/net-wins?booster=@${u}`,
    iconName: 'Target',
    cardBg: 'hover:border-purple-500/50 hover:bg-purple-500/5',
    badgeBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  },
  NET_WIN: {
    name: 'Cày Trận Thắng (Net Wins)',
    gameTag: 'LMHT / LoL',
    category: 'RANK',
    desc: 'Đảm bảo số trận thắng ròng, tăng điểm LP và cải thiện hệ số MMR.',
    href: (u) => `/services/lol/net-wins?booster=@${u}`,
    iconName: 'Target',
    cardBg: 'hover:border-purple-500/50 hover:bg-purple-500/5',
    badgeBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  },
  MASTERY: {
    name: 'Cày Thông Thạo Tướng',
    gameTag: 'LMHT / LoL',
    category: 'OTHER',
    desc: 'Cày điểm thông thạo & mở biểu cảm thông thạo cho tướng tủ yêu thích.',
    href: (u) => `/services/lol/mastery?booster=@${u}`,
    iconName: 'Medal',
    cardBg: 'hover:border-yellow-500/50 hover:bg-yellow-500/5',
    badgeBg: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  },
  LEVELING: {
    name: 'Cày Cấp Độ (Level 30)',
    gameTag: 'LMHT / LoL',
    category: 'OTHER',
    desc: 'Cày cấp tài khoản từ 1 lên 30 nhanh nhất để mở khoá đấu xếp hạng.',
    href: (u) => `/services/lol/leveling?booster=@${u}`,
    iconName: 'Zap',
    cardBg: 'hover:border-sky-500/50 hover:bg-sky-500/5',
    badgeBg: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  },
  COACHING: {
    name: 'Huấn Luyện & Duo 1-1',
    gameTag: 'LMHT / LoL',
    category: 'OTHER',
    desc: 'Phân tích replay, hướng dẫn tư duy macro/micro và sửa lỗi sai trực tiếp.',
    href: (u) => `/services/lol/coaching?booster=@${u}`,
    iconName: 'Users',
    cardBg: 'hover:border-rose-500/50 hover:bg-rose-500/5',
    badgeBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  },
  ONBET: {
    name: 'Cày Rank Sự Kiện / Onbet',
    gameTag: 'LMHT / LoL',
    category: 'OTHER',
    desc: 'Cày vé sự kiện, nhiệm vụ Battle Pass để nhận toàn bộ phần thưởng.',
    href: (u) => `/services/lol/onbet?booster=@${u}`,
    iconName: 'Banknote',
    cardBg: 'hover:border-violet-500/50 hover:bg-violet-500/5',
    badgeBg: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  },
};

function getRankIcon(rankName: string, isHighest: boolean = false): string {
  const r = (rankName || '').toLowerCase();
  if (r.includes('radiant')) return '/images/valorant/Radiant_Rank.png';
  if (r.includes('immortal')) return '/images/valorant/Immortal_3_Rank.png';
  if (r.includes('challenger') || r.includes('thách đấu')) return '/images/ranks/challenger.png';
  if (r.includes('grandmaster') || r.includes('đại cao thủ')) return '/images/ranks/grandmaster.png';
  if (r.includes('master') || r.includes('cao thủ')) return '/images/ranks/master.png';
  if (r.includes('diamond') || r.includes('kim cương')) return '/images/ranks/diamond.png';
  if (r.includes('emerald') || r.includes('lục bảo')) return '/images/ranks/emerald.png';
  if (r.includes('platinum') || r.includes('bạch kim')) return '/images/ranks/platinum.png';
  if (r.includes('gold') || r.includes('vàng')) return '/images/ranks/gold.png';
  if (r.includes('silver') || r.includes('bạc')) return '/images/ranks/silver.png';
  if (r.includes('bronze') || r.includes('đồng')) return '/images/ranks/bronze.png';
  if (r.includes('iron') || r.includes('sắt')) return '/images/ranks/iron.png';
  return isHighest ? '/images/valorant/Radiant_Rank.png' : '/images/ranks/diamond.png';
}

export default async function ShortProfilePage({ params }: Props) {
  const { username } = await params;
  const [data, ddragonVersion] = await Promise.all([
    getBooster(username),
    getLatestDDragonVersion(),
  ]);

  if (!data?.user || data.user.role !== 'BOOSTER') {
    notFound();
  }

  const { user, boosterData, reviews, relatedBoosters, stats } = data;
  const wins = stats?.wins || 0;
  const losses = stats?.losses || 0;
  const winRate = stats?.winRate || 0;
  const winRateTrendData = stats?.winRateTrendData || [];

  const championPool = boosterData?.service_settings?.playingChampions || [];
  const boosterName = boosterData?.displayName || boosterData?.username || data.user.username;
  const boosterUsername = boosterData?.username || data.user.username;

  // 1. Ưu tiên lấy các dịch vụ động do chính Booster này tự tạo trong Studio
  const customServicesList: any[] =
    boosterData?.service_settings?.customServices ||
    data.user?.booster_info?.service_settings?.customServices ||
    [];

  const selectedGamesList: string[] =
    boosterData?.service_settings?.selectedGames ||
    data.user?.booster_info?.service_settings?.selectedGames ||
    [];

  const coupon =
    boosterData?.service_settings?.coupon ||
    data.user?.booster_info?.service_settings?.coupon;

  const boosterSchedule =
    boosterData?.service_settings?.addonsConfig?.schedule ||
    data.user?.booster_info?.service_settings?.addonsConfig?.schedule;

  const matchedServices: ServiceItem[] = [];

  if (Array.isArray(customServicesList) && customServicesList.length > 0) {
    customServicesList.forEach((s) => {
      if (s.isActive === false || s.slug === 'duo-boost' || s.serviceType === 'duo-boost') return;

      // Nếu booster có danh sách tựa game nhận cày, chỉ hiển thị dịch vụ thuộc các game đó
      if (selectedGamesList.length > 0) {
        const sGame = (s.gameCode || 'LOL').toUpperCase();
        const isGameSelected = selectedGamesList.some((g) => {
          const code = (g || '').toUpperCase();
          return (
            code === sGame ||
            (sGame === 'LOL' && (code === 'LMHT' || code === 'LEAGUE')) ||
            (sGame === 'TFT' && code === 'DTCL') ||
            (sGame === 'AOV' && code === 'LIENQUAN')
          );
        });
        if (!isGameSelected) return;
      }
      matchedServices.push({
        key: s.id,
        name: s.name,
        gameTag: s.gameCode || 'Game',
        category: s.pricingType === 'PER_UNIT' ? 'OTHER' : 'RANK',
        desc:
          s.desc ||
          (s.pricingType === 'PER_UNIT'
            ? `${Number(s.price || 0).toLocaleString('vi-VN')} đ / ${s.unitName || 'điểm'}`
            : `${Number(s.price || 0).toLocaleString('vi-VN')} đ`),
        href: `/services/book/${s.id}`,
        iconName: 'Trophy',
        badgeBg:
          s.depositPercent < 100
            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
        cardBg: 'hover:border-blue-500/50 hover:bg-blue-500/5',
      });
    });
  } else {
    // Fallback nếu booster chưa tạo custom service
    const rawServices: string[] = boosterData?.services || [];
    const normalizedKeys = Array.from(
      new Set(
        rawServices.map((s) =>
          s.trim().toUpperCase().replace(/\s+/g, '_')
        )
      )
    );

    const addedNames = new Set<string>();
    for (const key of normalizedKeys) {
      const entry =
        SERVICE_REGISTRY[key] ||
        SERVICE_REGISTRY[key.replace(/S$/, '')] ||
        SERVICE_REGISTRY[`${key}S`];

      if (entry && !addedNames.has(entry.name)) {
        matchedServices.push({
          key,
          name: entry.name,
          gameTag: entry.gameTag,
          category: entry.category,
          desc: entry.desc,
          href: `/services/book/${key.toLowerCase()}?booster=@${boosterUsername}`,
          iconName: entry.iconName,
          badgeBg: entry.badgeBg,
          cardBg: entry.cardBg,
        });
        addedNames.add(entry.name);
      }
    }
  }

  const configuredGameCodes = Array.from(
    new Set(
      matchedServices
        .map((s) => (s.gameTag || '').toUpperCase().trim())
        .filter((code) => Boolean(code) && code !== 'GAME')
    )
  );

  // Chỉ hiển thị các tựa game mà Booster ĐÃ cấu hình & bật dịch vụ (bỏ các game mới chỉ tick chọn)
  const configuredBoosterGames = (() => {
    const rawGames: any[] = Array.isArray(boosterData?.games) ? boosterData.games : [];
    const sameGame = (a: string, b: string) => {
      const ca = (a || '').toUpperCase().trim();
      const cb = (b || '').toUpperCase().trim();
      if (ca === cb) return true;
      if (['LOL', 'LMHT', 'LEAGUE'].includes(ca) && ['LOL', 'LMHT', 'LEAGUE'].includes(cb)) return true;
      if (['AOV', 'LIENQUAN', 'LQM'].includes(ca) && ['AOV', 'LIENQUAN', 'LQM'].includes(cb)) return true;
      if (['TFT', 'DTCL'].includes(ca) && ['TFT', 'DTCL'].includes(cb)) return true;
      if (['VALORANT', 'VAL'].includes(ca) && ['VALORANT', 'VAL'].includes(cb)) return true;
      if (['WILDRIFT', 'WILD_RIFT', 'TOCCHIEN'].includes(ca) && ['WILDRIFT', 'WILD_RIFT', 'TOCCHIEN'].includes(cb)) return true;
      return false;
    };

    if (configuredGameCodes.length > 0) {
      return configuredGameCodes.map((code) => {
        const matched = rawGames.find((g) => sameGame(g?.gameCode || g?.game || '', code));
        if (matched) return matched;
        return {
          gameCode: code,
          ranks: [boosterData?.highestRank || 'Thách Đấu'],
          servers: ['VN'],
        };
      });
    }

    if (rawGames.length > 0) {
      // Ưu tiên game đã điền Rank lên đầu (tránh lấy nhầm game chưa cấu hình rank)
      const rankedGames = rawGames.filter((g) => Array.isArray(g?.ranks) && g.ranks.length > 0);
      return rankedGames.length > 0 ? rankedGames : rawGames;
    }
    return [
      {
        gameCode: 'LOL',
        ranks: [boosterData?.highestRank || 'Thách Đấu', boosterData?.currentRank || 'Cao Thủ'],
        servers: ['VN'],
      },
    ];
  })();

  const isReady = boosterData?.isReady ?? user?.booster_info?.isReady ?? true;
  const scheduleText = getBoosterWorkingScheduleText(boosterData || user);
  const cleanSchedule =
    scheduleText && scheduleText !== 'Chưa cập nhật' && scheduleText !== 'N/A'
      ? scheduleText.replace(/\s*->\s*/g, ' – ')
      : '';

  return (
    <div
      className="min-h-screen bg-[#090A0F] text-zinc-100 font-sans selection:bg-[#CCFF00] selection:text-[#090A0F] flex flex-col"
      style={{
        backgroundImage:
          'radial-gradient(circle at 15% 15%, rgba(204, 255, 0, 0.04) 0%, transparent 40%), radial-gradient(circle at 85% 30%, rgba(59, 130, 246, 0.05) 0%, transparent 40%), linear-gradient(to right, rgba(255, 255, 255, 0.02) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.02) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 100% 100%, 40px 40px, 40px 40px',
      }}
    >
      {/* Top Tactical Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#090A0F]/90 backdrop-blur-md border-b border-[#232734]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <BackButton fallbackUrl="/boosters" />

          {/* Technical Breadcrumb (Desktop) */}
          <div className="hidden md:flex items-center gap-2 font-mono text-xs text-zinc-500 min-w-0">
            <span>BOOSTERS</span>
            <span>/</span>
            <span className="truncate max-w-[180px] uppercase">{boosterName}</span>
            <span>/</span>
            <span className="text-zinc-200 font-bold whitespace-nowrap">ID: @{boosterUsername}</span>
          </div>

          {/* Live Ready Status Pill */}
          <div className="flex items-center shrink-0">
            <span
              className={`inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide uppercase border whitespace-nowrap shrink-0 ${
                isReady
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-700/50'
              }`}
            >
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                {isReady && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    isReady ? 'bg-emerald-500' : 'bg-zinc-500'
                  }`}
                />
              </span>
              <span className="sm:hidden">{isReady ? 'Sẵn sàng' : 'Đang bận'}</span>
              <span className="hidden sm:inline">{isReady ? 'Sẵn sàng nhận đơn' : 'Tạm nghỉ / Đang bận'}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Layout: Split Screen (Left Sticky Player Dossier + Right Tactical Content) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT SIDEBAR (4 Cols): PLAYER DOSSIER CARD (STICKY ON DESKTOP) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            {/* Primary Identity Card */}
            <div className="bg-[#11131A] border border-[#232734] rounded-2xl overflow-hidden shadow-2xl relative">
              {/* Animated Default Top Banner with TikTok-style progressive blur & fade */}
              <div className="h-36 sm:h-40 relative overflow-hidden bg-[#090A0F]">
                <img
                  src="/banner_booster_default.gif"
                  alt="LEORANK Booster Banner"
                  className="w-full h-full object-cover object-center"
                />
                {/* Top subtle scrim for badge legibility */}
                <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />
                {/* TikTok-style progressive blur feather at bottom edge */}
                <div
                  className="absolute inset-x-0 bottom-0 h-20 backdrop-blur-md pointer-events-none"
                  style={{
                    maskImage: 'linear-gradient(to bottom, transparent 0%, black 80%)',
                    WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 80%)',
                  }}
                />
                {/* Seamless multi-stop color dissolve into card surface (#11131A) — solid bottom 18% to eliminate sub-pixel seam */}
                <div
                  className="absolute inset-x-0 -bottom-[2px] h-28 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to top, #11131A 0%, #11131A 18%, rgba(17,19,26,0.9) 42%, rgba(17,19,26,0.48) 70%, transparent 100%)',
                  }}
                />
                <div className="absolute top-3 left-4 right-4 flex justify-between items-start gap-2 z-10">
                  <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-black/65 backdrop-blur-md text-zinc-100 border border-white/15 uppercase shadow-sm whitespace-nowrap">
                    VERIFIED • {boosterData?.tierName || 'PRO'}
                  </span>
                  <span className="lg:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 backdrop-blur-md border border-emerald-400/40 text-emerald-300 text-[11px] font-semibold whitespace-nowrap shrink-0">
                    <CheckCircle2 size={12} className="shrink-0" />
                    Đã xác thực
                  </span>
                </div>
              </div>

              <div className="px-4 pb-5 sm:px-6 sm:pb-6">
                {/* Circular Avatar + Name/@username vertically centered on avatar diameter on mobile; Verified Badge on desktop */}
                <div className="relative -mt-10 sm:-mt-12 mb-3 lg:mb-4 flex items-center lg:items-end justify-between gap-3">
                  <div className="relative shrink-0">
                    <div
                      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px] shadow-lg ${
                        isReady
                          ? 'bg-gradient-to-br from-[#CCFF00] via-emerald-400 to-blue-500'
                          : 'bg-zinc-700'
                      }`}
                    >
                      <div className="relative w-full h-full rounded-full overflow-hidden bg-[#090A0F]">
                        <BoosterAvatar
                          src={boosterData?.profile?.avatar || '/default-avatar.png'}
                          alt={boosterName}
                        />
                      </div>
                    </div>
                    <span
                      className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full font-mono text-[9px] sm:text-[10px] font-extrabold tracking-wider border-2 border-[#11131A] whitespace-nowrap ${
                        isReady ? 'bg-emerald-500 text-[#090A0F]' : 'bg-zinc-700 text-zinc-200'
                      }`}
                    >
                      {isReady ? 'ONLINE' : 'TẠM NGHỈ'}
                    </span>
                  </div>

                  {/* Mobile & Tablet (< lg): Name + @username centered on avatar horizontal diameter */}
                  <div className="lg:hidden flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h1 className="text-lg sm:text-xl font-black text-white tracking-tight leading-tight truncate">
                        {boosterName}
                      </h1>
                      <div className="shrink-0">
                        <UserBadge role="BOOSTER" size="md" />
                      </div>
                    </div>
                    <p className="font-mono text-xs text-zinc-400 mt-0.5 truncate">
                      @{boosterUsername}
                    </p>
                  </div>

                  {/* Desktop (lg+): Verified badge on right */}
                  <div className="hidden lg:flex flex-col items-end gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold whitespace-nowrap">
                      <CheckCircle2 size={13} className="shrink-0" />
                      Đã xác thực
                    </span>
                  </div>
                </div>

                {/* Mobile (< lg): Working schedule cleanly below avatar+name row */}
                {cleanSchedule && (
                  <p className="lg:hidden font-mono text-xs text-zinc-400 mb-4 leading-relaxed break-words">
                    {cleanSchedule}
                  </p>
                )}

                {/* Desktop (lg+): Name, Handle & Full Schedule */}
                <div className="hidden lg:block mb-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-black text-white tracking-tight leading-tight break-words">
                      {boosterName}
                    </h1>
                    <UserBadge role="BOOSTER" size="lg" />
                  </div>
                  <p className="font-mono text-xs sm:text-sm text-zinc-400 mt-1 break-words leading-relaxed">
                    @{boosterUsername}
                    {cleanSchedule ? ` • ${cleanSchedule}` : ''}
                  </p>
                </div>

                {/* 2x2 KPI Grid */}
                <div className="mb-5">
                  <BoosterProfileHeaderActions
                    mode="stats"
                    boosterId={user._id.toString()}
                    boosterUsername={boosterUsername}
                    boosterName={boosterName}
                    initialLikesCount={boosterData?.likes_count || boosterData?.favoritesCount || 0}
                    rating={boosterData?.rating || 0}
                    reviewsCount={reviews?.length || 0}
                    completedOrders={boosterData?.completed_orders || 0}
                    highestRank={boosterData?.highestRank || 'N/A'}
                  />
                </div>

                {/* Primary CTAs */}
                <BoosterProfileHeaderActions
                  mode="actions"
                  boosterId={user._id.toString()}
                  boosterUsername={boosterUsername}
                  boosterName={boosterName}
                  initialLikesCount={boosterData?.likes_count || boosterData?.favoritesCount || 0}
                  rating={boosterData?.rating || 0}
                  reviewsCount={reviews?.length || 0}
                  completedOrders={boosterData?.completed_orders || 0}
                  highestRank={boosterData?.highestRank || 'N/A'}
                />
              </div>
            </div>

            {/* Operational Standards Card (4 Guarantees) */}
            <div className="bg-[#11131A] border border-[#232734] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3.5">
                <span className="font-mono text-xs uppercase tracking-wider text-zinc-400 font-bold">
                  Tiêu chuẩn vận hành
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#090A0F]/60 border border-[#232734]/80">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                    <Zap size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-200">Xử lý trong 15p</div>
                    <div className="text-[11px] text-zinc-500">Phản hồi &amp; nhận acc siêu tốc</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#090A0F]/60 border border-[#232734]/80">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                    <Lock size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-200">Bảo mật IP / VPN</div>
                    <div className="text-[11px] text-zinc-500">Ẩn danh tuyệt đối khu vực</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#090A0F]/60 border border-[#232734]/80">
                  <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                    <Shield size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-200">Không dùng Tool</div>
                    <div className="text-[11px] text-zinc-500">100% kỹ năng tay tuyển thủ</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#090A0F]/60 border border-[#232734]/80">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                    <TrendingUp size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-200">Tỉ lệ thắng cao</div>
                    <div className="text-[11px] text-zinc-500">Duy trì Winrate trên 85%+</div>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT CONTENT (8 Cols): BIO, GAMES/SERVICES, RANK + PERFORMANCE, SPECIALTY */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* Booster Active Coupon Banner */}
            {coupon?.isActive && coupon?.code && (
              <div className="bg-gradient-to-r from-blue-900/30 via-purple-900/30 to-blue-900/20 border border-blue-500/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xl">
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/30">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm sm:text-base font-bold text-white flex items-center flex-wrap gap-2">
                      <span className="break-words">Ưu đãi độc quyền từ {boosterName}</span>
                      <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30 whitespace-nowrap shrink-0">
                        Giảm {coupon.discountPercent}%
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      Áp dụng khi thanh toán với mã:{' '}
                      <span className="font-mono font-bold text-blue-400 whitespace-nowrap">{coupon.code}</span>
                    </div>
                  </div>
                </div>
                <div className="px-4 py-2 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-300 font-mono font-bold text-sm text-center whitespace-nowrap shrink-0">
                  {coupon.code}
                </div>
              </div>
            )}

            {/* 1. Bio / Giới thiệu về Booster */}
            <section className="bg-[#11131A] border border-[#232734] rounded-2xl p-5 sm:p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#CCFF00]/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-1.5 h-5 bg-[#CCFF00] rounded-full shrink-0" />
                <h2 className="text-base sm:text-lg font-bold text-white uppercase tracking-wide">
                  Giới thiệu về Booster
                </h2>
              </div>
              <blockquote className="bg-[#090A0F]/90 border-l-2 border-[#CCFF00] p-4 rounded-r-xl text-zinc-300 text-sm sm:text-base leading-relaxed italic whitespace-pre-line">
                “{boosterData?.bio?.trim() || 'Booster chuyên nghiệp, cam kết tốc độ cày nhanh, bảo mật tài khoản và tỉ lệ thắng cao nhất.'}”
              </blockquote>
            </section>

            {/* 2. Tựa Game, Dịch Vụ Cung Cấp & Đánh Giá Khách Hàng */}
            <BoosterProfileRightSection
              boosterId={user._id.toString()}
              boosterUsername={boosterUsername}
              boosterName={boosterName}
              boosterAvatar={boosterData?.profile?.avatar}
              boosterGames={configuredBoosterGames}
              customServices={customServicesList}
              reviews={reviews || []}
            />

            {/* 3. Trình Độ & Cấp Bậc + Phong Độ 30 Ngày (2 Cột Song Song) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              <div className="md:col-span-7 min-w-0">
                <BoosterRankShowcase
                  boosterGames={configuredBoosterGames}
                  defaultCurrentRank={boosterData?.currentRank || 'Cao Thủ'}
                  defaultHighestRank={boosterData?.highestRank || 'Thách Đấu'}
                  performanceScore={boosterData?.performanceScore || 88}
                  tier={boosterData?.tier || 'DIAMOND'}
                  tierName={boosterData?.tierName || 'Diamond'}
                />
              </div>

              <section className="md:col-span-5 bg-[#11131A] border border-[#232734] rounded-2xl p-5 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <TrendingUp size={18} className="text-emerald-400 shrink-0" />
                      <h2 className="text-sm sm:text-base font-bold text-white uppercase truncate">
                        Phong độ (30d)
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-500 whitespace-nowrap shrink-0">
                      Match History
                    </span>
                  </div>

                  {wins + losses > 0 ? (
                    <div className="my-3 p-4 rounded-xl bg-[#090A0F] border border-emerald-500/25">
                      <div className="flex items-baseline flex-wrap gap-2">
                        <span className="font-mono text-3xl sm:text-4xl font-extrabold text-emerald-400">
                          {winRate}%
                        </span>
                        <span className="text-xs text-zinc-400 whitespace-nowrap">
                          ({wins} Thắng - {losses} Thua)
                        </span>
                      </div>
                      {winRateTrendData.length > 0 && (
                        <div className="pt-2">
                          <SparklineChart data={winRateTrendData} color="#34d399" height={48} />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="my-3 p-4 rounded-xl bg-[#090A0F] border border-emerald-500/25">
                      <div className="flex items-baseline flex-wrap gap-2">
                        <span className="font-mono text-3xl sm:text-4xl font-extrabold text-emerald-400">
                          100%
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold whitespace-nowrap">
                          Cam kết chất lượng
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#181B24] rounded-full overflow-hidden mt-3">
                        <div className="h-full bg-gradient-to-r from-emerald-500 to-[#CCFF00] w-full" />
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed pt-2 border-t border-[#232734]">
                  {wins + losses > 0
                    ? 'Dữ liệu hiệu suất thực tế được ghi nhận tự động từ lịch sử đơn hàng hoàn thành.'
                    : 'Chưa phát sinh trận đấu nào trong 30 ngày qua. Booster sẵn sàng nhận đơn mới với cam kết tỉ lệ thắng cao nhất!'}
                </p>
              </section>
            </div>

            {/* 4. Chuyên môn & Vị trí sở trường */}
            <BoosterSpecialtyCard
              boosterGames={configuredBoosterGames}
              championPool={championPool}
              ddragonVersion={ddragonVersion}
            />
          </div>
        </div>

        {/* Related Boosters Section */}
        <div className="mt-10">
          <RelatedBoosters currentBooster={boosterData} relatedBoosters={relatedBoosters || []} />
        </div>

        {/* Footer */}
        <footer className="mt-14 pt-6 border-t border-[#232734] flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-3">
          <div className="flex items-center gap-4">
            <Link href="/help" className="hover:text-zinc-300 transition-colors">
              FAQ
            </Link>
            <Link href="/contact" className="hover:text-zinc-300 transition-colors">
              Liên hệ
            </Link>
          </div>
          <div>© LEORANK GG — All Rights Reserved</div>
        </footer>
      </main>
    </div>
  );
}
