// src/app/services/[game]/[service]/page.tsx
'use client';
import BarLoader from '@/components/ui/BarLoader';

import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import BackButton from '@/components/BackButton';
import ServerFlag from '@/components/ServerFlag';
import ServiceSeoGuideAndFaq from './components/ServiceSeoGuideAndFaq';
import OrderDirectCheckoutModal from '@/components/finance/OrderDirectCheckoutModal';
import { getAovTopBadgeById } from '@/lib/aovTopBadges';
import { API_BASE_URL, sanitizeLookupErrorMessage } from '@/lib/api';
import {
  calculateKeoRankTierPrice,
  normalizeLolTierId,
  getLolTierById,
} from '@/lib/lolKeoRankTiers';
import { trackSeoEvent } from '@/lib/analytics';
import { AnimatePresence, motion } from 'framer-motion';
import UserBadge from '@/components/UserBadge';
import {
  Trophy,
  Target,
  Swords,
  TrendingUp,
  Zap,
  Medal,
  Users,
  Banknote,
  Shield,
  ShieldCheck,
  Star,
  CheckCircle2,
  Info,
  Calendar,
  Lock,
  ArrowRight,
  Loader2,
  Tag,
  Gamepad2,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  Crown,
  Check,
  Search,
  Shuffle,
  X,
  ArrowRightLeft,
  ChevronRight,
  Globe,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatRankDisplayVi } from '@/lib/riotRanks';
import { getGameById, GAMES_CATALOG, getServiceMeta, LOL_PROMOTION_SERIES, PromotionTierItem, LOL_PLACEMENT_TIERS, getPlacementTiers, PlacementTierItem } from '@/lib/games';
import {
  LOL_RANK_STEPS,
  VALORANT_RANK_STEPS,
  AOV_RANK_STEPS,
  calculateRankBoost,
  RankDivision,
  AddonSelections,
  getRankSteps,
  getRankImage,
  getPointBoostTiers,
  PointBoostTierSegment,
  resolveValorantPointBracket,
  getValorantBracketRange,
  VALORANT_DEFAULT_MAX_RR,
} from '@/lib/rank-calculator';
import {
  AOV_RANK_IMAGES,
  AOV_STAR_TIERS,
  AOV_TIER_PACKAGES,
  calculateAovStarBoost,
  calculateAovOddStarBoost,
  calculateAovOddStarTargetRank,
  getAovHighRankByStars,
  getAovOddStarStepsForSegment,
  getAovTierPackageCurrentTotal,
  resolveAovStarRate,
} from '@/lib/aov';

import { StarIcon, renderWithStarIcon } from './components/StarIcon';
import { getMobaLanes, getLaneMeta, isMobaGame, LaneMeta, mapSelectedRolesToFilterTags } from '@/lib/lanes';
import { getServersForGame } from '@/lib/servers';
import { VALORANT_AGENTS_DATA } from '@/lib/valorantAgents';
import { ProviderLogo } from './components/ProviderLogo';
import {
  LolServer,
  LOL_SERVERS,
  ACCOUNT_TYPES,
  AOV_ACCOUNT_TYPES,
  LP_GAIN_OPTIONS,
  RR_GAIN_OPTIONS,
  VALORANT_TIER_CONFIG,
  TIER_CONFIG,
  AOV_TIER_CONFIG,
  AOV_SINGLE_STEP_TIERS,
  DIVISIONS,
  DIVISION_TO_NUM,
  NUM_TO_DIVISION,
  VALORANT_DIVISIONS,
  getRankStepId,
  getDivisionsForTier,
  findRankStepIndex,
  PLACEMENT_TIER_MULTIPLIERS,
  PLACEMENT_AVAILABLE_TIERS,
} from './constants/bookingConfig';
import { RankSelectModal } from './components/modals/RankSelectModal';
import { ServerSelectModal } from './components/modals/ServerSelectModal';
import ChampionModal from '@/components/champion/ChampionModal';
import aovHeroesFallback from '@/lib/aov_heroes.json';
import { BoosterSelectModal } from './components/modals/BoosterSelectModal';
import { BoosterSelectionSection } from './components/sections/BoosterSelectionSection';
import { RiotAccountCheckerSection } from './components/sections/RiotAccountCheckerSection';
import { LevelingBoostSection } from './components/sections/LevelingBoostSection';
import {
  CoachingBoostSection,
  COACHING_MODES,
  CoachingTypeKey,
} from './components/sections/CoachingBoostSection';
import { PointAndStarBoostSection } from './components/sections/PointAndStarBoostSection';
import { PromotionSeriesSection } from './components/sections/PromotionSeriesSection';
import { MatchesBoostSection } from './components/sections/MatchesBoostSection';
import { PlacementsBoostSection } from './components/sections/PlacementsBoostSection';
import { RankLadderSection } from './components/sections/RankLadderSection';
import { LpGainSection, GainAnalysisInfo, GAIN_TIER_ORDER } from './components/sections/LpGainSection';
import { QueueAndServerSection } from './components/sections/QueueAndServerSection';
import { AddonsAndRolesSection } from './components/sections/AddonsAndRolesSection';
import { AccountCredentialsSection } from './components/sections/AccountCredentialsSection';
import { CustomServiceSection } from './components/sections/CustomServiceSection';
import { OrderSummarySidebar } from './components/sections/OrderSummarySidebar';
import { getLocalDateString, validateScheduleWithBooster } from '@/lib/booster-helpers';
import {
  isBuiltInDedicatedSlug,
  resolveCustomServiceConfig,
  slugifyServiceName,
} from '@/lib/service-slug';
import InsufficientBalanceModal from '@/components/common/InsufficientBalanceModal';
import DepositModal from '@/components/dashboard/DepositModal';

function ServiceBookingContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const gameId = (params?.game as string) || 'lol';
  const serviceSlug = (params?.service as string) || 'rank-boost';
  const boosterQuery = searchParams.get('booster') || '';
  const cleanBoosterUsername = boosterQuery.replace(/^@+/, '');

  const game = getGameById(gameId) || GAMES_CATALOG[0];
  const serviceMeta = getServiceMeta(game.id, serviceSlug);
  const serviceDef =
    game.defaultServices.find((s) => s.slug === serviceSlug) ||
    serviceMeta || {
      slug: serviceSlug,
      name: serviceSlug === 'rank-boost' ? 'Cày Rank / Elo Siêu Tốc' : 'Dịch Vụ Cày Thuê',
      desc: 'Dịch vụ cày thuê chuyên nghiệp cam kết tốc độ và bảo mật.',
      iconName: 'Trophy',
      pricingType: (serviceSlug === 'rank-boost' ? 'TIER_MATRIX' : 'FIXED') as any,
      defaultPrice: 100000,
      depositPercent: 100,
      requiredFields: ['account_credentials'],
    };

  const isValorant = (game.id || '').toUpperCase() === 'VALORANT';
  const isAov = ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes((game.id || '').toUpperCase());
  const isMatches = serviceSlug === 'matches';
  const isPlacements = serviceSlug === 'placements';
  const isPromotion = serviceSlug === 'promotion';
  const isLeveling = serviceSlug === 'leveling';
  const isCoaching = serviceSlug === 'coaching';
  const levelingMaxCap = isValorant ? 20 : 30;
  const isBasePointBoost =
    !isMatches &&
    !isPlacements &&
    !isLeveling &&
    !isCoaching &&
    isBuiltInDedicatedSlug(serviceSlug) &&
    (serviceSlug === 'net-wins' ||
      serviceSlug === 'star-boost' ||
      (serviceDef.pricingType as string) === 'TIER_PER_POINT');
  const isAovRankOrStar = isAov && (serviceSlug === 'rank-boost' || serviceSlug === 'net-wins');
  const isPointBoost = isAovRankOrStar ? serviceSlug === 'net-wins' : isBasePointBoost;
  const activeServiceSlug = serviceSlug;
  const activeRankSteps = isValorant ? VALORANT_RANK_STEPS : isAov ? AOV_RANK_STEPS : LOL_RANK_STEPS;
  const activeTierConfig = isValorant ? VALORANT_TIER_CONFIG : isAov ? AOV_TIER_CONFIG : TIER_CONFIG;
  const activeDivisions = isValorant ? VALORANT_DIVISIONS : DIVISIONS;
  const activeGainOptions = isValorant ? RR_GAIN_OPTIONS : LP_GAIN_OPTIONS;
  const activeAccountTypes = isAov ? AOV_ACCOUNT_TYPES : ACCOUNT_TYPES;

  // 1. States cho Cày Rank (Rank Calculator)
  const [currentRankId, setCurrentRankId] = useState<string>(
    isValorant ? 'GOLD_1' : isAov ? 'DIAMOND_5' : 'GOLD_4'
  );
  const [desiredRankId, setDesiredRankId] = useState<string>(
    isValorant ? 'GOLD_2' : isAov ? 'VETERAN_5' : 'GOLD_3'
  );
  const [lpGain, setLpGain] = useState<string>('20_24');
  const [queueType, setQueueType] = useState<string>(searchParams.get('queueType') || 'SOLO_DUO');
  const [server, setServer] = useState<string>('VN');

  // States cho Cày Cấp Độ (Leveling: LMHT 1-30, Valorant 1-20)
  const [currentLevel, setCurrentLevel] = useState<number>(() => {
    const qLevel = Number(searchParams.get('level'));
    if (Number.isFinite(qLevel) && qLevel >= 1 && qLevel < levelingMaxCap) {
      return Math.floor(qLevel);
    }
    return 1;
  });
  const [desiredLevel, setDesiredLevel] = useState<number>(levelingMaxCap);

  // States cho Huấn Luyện Coaching 1-1 (Đa tựa game)
  const [coachingType, setCoachingType] = useState<CoachingTypeKey>('LIVE_COACHING');
  const [isDiscordConnected, setIsDiscordConnected] = useState<boolean>(false);
  const [coachingScheduleConflict, setCoachingScheduleConflict] = useState<string | null>(null);
  const [coachingHours, setCoachingHours] = useState<number>(() => {
    const qHours = Number(searchParams.get('hours'));
    return Number.isFinite(qHours) && qHours >= 1 && qHours <= 20 ? Math.floor(qHours) : 2;
  });
  const [discordId, setDiscordId] = useState<string>('');
  const [coachingRiotId, setCoachingRiotId] = useState<string>('');
  const [coachingVodLink, setCoachingVodLink] = useState<string>('');
  const [coachingGoals, setCoachingGoals] = useState<string[]>([]);
  const [coachingDate, setCoachingDate] = useState<string>(() => {
    const d = new Date(Date.now() + 30 * 60 * 1000);
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
  });
  const [coachingTime, setCoachingTime] = useState<string>(() => {
    const d = new Date(Date.now() + 30 * 60 * 1000);
    return d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Ho_Chi_Minh',
    });
  });

  // States cho Cày Theo Số Trận (Matches: 1 - 10 trận)
  const [matchCount, setMatchCount] = useState<number>(() => {
    const qMatches = Number(searchParams.get('matches'));
    return qMatches >= 1 && qMatches <= 10 ? qMatches : 3;
  });

  // States cho Phân Hạng Đầu Mùa (Placements: 1 - 5 trận, Rank mùa trước từ Sắt đến Cao Thủ)
  const [previousSeasonRank, setPreviousSeasonRank] = useState<string>(() => {
    const qPrev = (searchParams.get('prevRank') || '').toUpperCase().trim();
    const allowed = ['UNRANKED', 'IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'ASCENDANT', 'IMMORTAL', 'MASTER'];
    return allowed.includes(qPrev) ? qPrev : 'GOLD';
  });
  const [placementMatches, setPlacementMatches] = useState<number>(() => {
    const q = Number(searchParams.get('matches'));
    return q >= 1 && q <= 5 ? q : 5;
  });

  // Point Boost States (Cày Điểm RR / LP / Sao)
  const pointTiers = useMemo(() => getPointBoostTiers(game.id), [game.id]);
  const [selectedPointSegment, setSelectedPointSegment] = useState<string>(
    isValorant ? 'immortal1_2' : isAov ? 'diamond_veteran' : 'master'
  );
  const [currentPoints, setCurrentPoints] = useState<number>(isValorant ? 40 : 0);
  const [desiredPoints, setDesiredPoints] = useState<number>(isValorant ? 100 : isAov ? 10 : 100);
  const [valorantMaxRR, setValorantMaxRR] = useState<number>(VALORANT_DEFAULT_MAX_RR);
  const [valorantLeaderboardMeta, setValorantLeaderboardMeta] = useState<{
    source: 'live' | 'fallback';
    top1Player?: string;
  }>({ source: 'fallback' });

  // Tự động lấy mức RR của Top 1 Leaderboard Valorant theo server (cached 30 phút ở Backend, fallback 2000 RR)
  useEffect(() => {
    if (!isValorant || !isPointBoost) return;
    let cancelled = false;
    fetch(`/api/valorant/leaderboard-top?server=${encodeURIComponent(server || 'VN')}`)
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return;
        const maxVal = Number(res?.maxRR || res?.top1RR || 0);
        if (Number.isFinite(maxVal) && maxVal >= 550) {
          setValorantMaxRR(maxVal);
          setValorantLeaderboardMeta({
            source: res?.source === 'live' ? 'live' : 'fallback',
            top1Player: res?.top1Player,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isValorant, isPointBoost, server]);

  // Trạng thái cày sao lẻ cho Liên Quân Mobile (Dưới Cao Thủ: Đồng -> Tinh Anh)
  const [aovOddStartStepId, setAovOddStartStepId] = useState<string>('DIAMOND_2'); // Mặc định Kim Cương II
  const [aovOddCurrentStarsInDiv, setAovOddCurrentStarsInDiv] = useState<number>(3); // Đang có 3 sao
  const [aovOddStarsToAdd, setAovOddStarsToAdd] = useState<number>(2); // Muốn cày thêm +2 sao

  const isSelectedAovHighStar = useMemo(() => {
    if (!isAov) return false;
    return Boolean(AOV_STAR_TIERS.find((t) => t.id === selectedPointSegment)?.isHighEloRange);
  }, [isAov, selectedPointSegment]);

  const gainedPoints = useMemo(() => {
    if (isAov && !isSelectedAovHighStar) {
      return Math.max(1, aovOddStarsToAdd);
    }
    return Math.max(0, desiredPoints - currentPoints);
  }, [isAov, isSelectedAovHighStar, aovOddStarsToAdd, desiredPoints, currentPoints]);

  const isPointInvalid = useMemo(() => {
    if (!isPointBoost) return false;
    if (isAov && !isSelectedAovHighStar) {
      return aovOddStarsToAdd < 1;
    }
    return currentPoints >= desiredPoints || currentPoints < 0 || desiredPoints < 0;
  }, [isPointBoost, isAov, isSelectedAovHighStar, aovOddStarsToAdd, currentPoints, desiredPoints]);

  // States cho Chuỗi Thăng Hạng, Gói Tùy Chỉnh & Cày Rank
  const isCustomService =
    !isPointBoost &&
    !isPromotion &&
    !isMatches &&
    !isPlacements &&
    !isLeveling &&
    !isCoaching &&
    !isBuiltInDedicatedSlug(serviceSlug);
  const isRankBoost =
    !isPointBoost &&
    !isPromotion &&
    !isMatches &&
    !isPlacements &&
    !isLeveling &&
    !isCoaching &&
    !isCustomService;
  const isRiotGame = ['lol', 'valorant', 'tft'].includes((game.id || '').toLowerCase());

  // Tra cứu / Kiểm tra thông tin tài khoản Riot (Rank & LP)
  const [accountCheckInput, setAccountCheckInput] = useState(searchParams.get('ingame') || '');
  const [isCheckingAccount, setIsCheckingAccount] = useState(false);
  const [accountCheckError, setAccountCheckError] = useState('');
  const [checkedAccount, setCheckedAccount] = useState<{
    gameName: string;
    tagLine: string;
    riotId: string;
    tier: string;
    tierVi: string;
    rank: string;
    lp: number;
    wins: number;
    losses: number;
    queueName: string;
    isMock?: boolean;
    allLeagues?: any[];
    gainAnalysis?: GainAnalysisInfo | null;
    lastSeasonRank?: string | null;
    accountLevel?: number | null;
    minRankedLevel?: number;
  } | null>(null);

  // Fallback ước lượng Gain/MMR nếu API chưa trả về gainAnalysis (đảm bảo tương thích ngược)
  const resolveLeagueGainAnalysis = useCallback(
    (league: any, apiGainAnalysis?: GainAnalysisInfo | null): GainAnalysisInfo => {
      if (league?.gainAnalysis?.recommendedGainId) {
        return league.gainAnalysis as GainAnalysisInfo;
      }
      if (apiGainAnalysis?.recommendedGainId) {
        return apiGainAnalysis;
      }
      if (isValorant) {
        return {
          recommendedGainId: '20_24',
          lockMode: 'STRICT',
          source: 'valorant_fallback',
          sampleSize: 0,
          recentWinGains: [],
          summary: 'Chưa có dữ liệu lịch sử RR gần đây — áp dụng mức tiêu chuẩn 20–24 RR (0%).',
        };
      }
      const wins = Math.max(0, Number(league?.wins ?? 0));
      const losses = Math.max(0, Number(league?.losses ?? 0));
      const totalGames = wins + losses;
      const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 1000) / 10 : 50;
      const isVeteran = Boolean(league?.veteran);
      const isHotStreak = Boolean(league?.hotStreak);

      if (totalGames < 10) {
        return {
          recommendedGainId: '20_24',
          lockMode: 'FLOOR',
          source: totalGames > 0 ? 'lol_league_stats' : 'lol_default',
          sampleSize: totalGames,
          winRate,
          totalGames,
          isVeteran,
          isHotStreak,
          summary:
            totalGames > 0
              ? `Mới đánh ${totalGames} trận (${wins}W/${losses}L) — áp dụng mức tiêu chuẩn 20–24 LP.`
              : 'Chưa có lịch sử xếp hạng mùa này — áp dụng mức tiêu chuẩn 20–24 LP.',
        };
      }
      if ((totalGames >= 60 && winRate < 45) || (isVeteran && winRate < 46)) {
        return {
          recommendedGainId: 'UNDER_15',
          lockMode: 'FLOOR',
          source: 'lol_league_stats',
          sampleSize: totalGames,
          winRate,
          totalGames,
          isVeteran,
          isHotStreak,
          summary: `Cảnh báo Hell Elo (${wins}W/${losses}L · ${winRate}% WR) — khóa tối đa mức < 15 LP.`,
        };
      }
      if ((totalGames >= 40 && winRate < 49) || (isVeteran && winRate < 50)) {
        return {
          recommendedGainId: '15_19',
          lockMode: 'FLOOR',
          source: 'lol_league_stats',
          sampleSize: totalGames,
          winRate,
          totalGames,
          isVeteran,
          isHotStreak,
          summary: `MMR dưới chuẩn (${wins}W/${losses}L · ${winRate}% WR) — khóa tối đa mức 15–19 LP.`,
        };
      }
      if ((winRate >= 58 && totalGames >= 12) || (isHotStreak && winRate >= 54 && totalGames >= 15)) {
        return {
          recommendedGainId: '25_PLUS',
          lockMode: 'FLOOR',
          source: 'lol_league_stats',
          sampleSize: totalGames,
          winRate,
          totalGames,
          isVeteran,
          isHotStreak,
          summary: `MMR cao (${wins}W/${losses}L · ${winRate}% WR) — đủ điều kiện mức ≥ 25 LP (-10%).`,
        };
      }
      return {
        recommendedGainId: '20_24',
        lockMode: 'FLOOR',
        source: 'lol_league_stats',
        sampleSize: totalGames,
        winRate,
        totalGames,
        isVeteran,
        isHotStreak,
        summary: `MMR tiêu chuẩn (${wins}W/${losses}L · ${winRate}% WR) — khóa tối đa mức 20–24 LP.`,
      };
    },
    [isValorant]
  );

  // Guard khi khách bấm chọn mức LP/RR Gain (chặn gian lận Hell Elo)
  const handleSelectLpGain = useCallback(
    (nextGainId: string) => {
      const analysis = checkedAccount?.gainAnalysis;
      if (analysis) {
        if (analysis.lockMode === 'STRICT') {
          if (nextGainId !== analysis.recommendedGainId) {
            toast.info(
              'Mức RR Gain đã được tự động xác thực và khóa cứng theo lịch sử trận thắng thực tế từ Riot Games.'
            );
          }
          return;
        }
        if (analysis.lockMode === 'FLOOR') {
          const recIdx = GAIN_TIER_ORDER.indexOf(analysis.recommendedGainId);
          const nextIdx = GAIN_TIER_ORDER.indexOf(nextGainId as any);
          if (recIdx >= 0 && nextIdx >= 0 && nextIdx < recIdx) {
            toast.warning(
              'Tài khoản không đủ chỉ số MMR để chọn mức điểm cộng này. Bạn chỉ có thể giữ nguyên hoặc chọn mức thấp hơn nếu nick bị Hell Elo nặng hơn!'
            );
            return;
          }
        }
      }
      setLpGain(nextGainId);
    },
    [checkedAccount?.gainAnalysis]
  );

  const [selectedPromoId, setSelectedPromoId] = useState<string>('promo_platinum_1');
  const selectedPromo = useMemo(() => {
    return LOL_PROMOTION_SERIES.find((p) => p.id === selectedPromoId) || LOL_PROMOTION_SERIES[4];
  }, [selectedPromoId]);

  // Modals States
  const [isRankModalOpen, setIsRankModalOpen] = useState(false);
  const [rankModalTarget, setRankModalTarget] = useState<'CURRENT' | 'DESIRED'>('CURRENT');
  const [tempTier, setTempTier] = useState<string>(isAov ? 'DIAMOND' : 'GOLD');
  const [tempDivision, setTempDivision] = useState<string>(isValorant ? '1' : isAov ? 'V' : 'IV');

  const [isServerModalOpen, setIsServerModalOpen] = useState(false);

  const [showGainTooltip, setShowGainTooltip] = useState(false);

  // 2. States cho Tùy chọn mở rộng (Addons)
  const isMoba = useMemo(() => isMobaGame(game.id), [game.id]);
  const mobaLanes = useMemo(() => getMobaLanes(game.id), [game.id]);

  const [addons, setAddons] = useState<AddonSelections>({
    schedule: false,
    specificRole: false,
    selectedRoles: ['jungle'],
    specificChamps: false,
    livestream: false,
    flash: false,
    duo: false,
  });

  // Tự động đồng bộ selectedRoles phù hợp với tựa game (LMHT mặc định Jungle, Liên Quân có Bất Kỳ)
  useEffect(() => {
    const hasRandom = mobaLanes.some((l) => l.id === 'random');
    setAddons((prev) => {
      const current = prev.selectedRoles || [];
      const hasInvalid = current.some((r) => !mobaLanes.some((l) => l.id === r));
      if (current.length === 0 || hasInvalid) {
        const defaultRole = hasRandom ? 'random' : (mobaLanes[0]?.id || 'jungle');
        return {
          ...prev,
          selectedRoles: [defaultRole],
        };
      }
      return prev;
    });
  }, [mobaLanes]);

  const handleToggleLane = useCallback((laneId: string) => {
    setAddons((prev) => {
      const current = prev.selectedRoles || [];

      if (laneId === 'random') {
        if (current.includes('random')) {
          return { ...prev, selectedRoles: [] };
        }
        return { ...prev, selectedRoles: ['random'] };
      }

      let updated = current.filter((id) => id !== 'random');
      if (updated.includes(laneId)) {
        updated = updated.filter((id) => id !== laneId);
      } else {
        if (updated.length >= 2) {
          toast.info('Bạn chỉ được chọn tối đa 2 vị trí đường. Bấm vào đường đã chọn nếu muốn đổi vị trí!');
          return prev;
        }
        updated.push(laneId);
      }
      return { ...prev, selectedRoles: updated };
    });
  }, []);

  // 3. States cho Thông tin tài khoản cần cày
  const [accountType, setAccountType] = useState<string>(isAov ? 'Garena' : 'Riot');
  const [ingameAccount, setIngameAccount] = useState('');
  const [ingamePassword, setIngamePassword] = useState('');
  const [customDiscordId, setCustomDiscordId] = useState('');
  const [customUnitMode, setCustomUnitMode] = useState<'MATCH' | 'HOUR'>('MATCH');
  const [customQuantity, setCustomQuantity] = useState<number>(3);
  const [orderNote, setOrderNote] = useState('');

  // 4. States cho Booster được chỉ định
  const [assignedBooster, setAssignedBooster] = useState<any>(null);
  const [loadingBooster, setLoadingBooster] = useState(false);
  const [boosterList, setBoosterList] = useState<any[]>([]);
  const [isManualSelectBooster, setIsManualSelectBooster] = useState(Boolean(cleanBoosterUsername));
  const [isBoosterModalOpen, setIsBoosterModalOpen] = useState(false);

  // 4b. Danh sách tướng và modal chọn tướng cho tính năng "Tùy chọn tướng (+30%)"
  const [championsList, setChampionsList] = useState<any[]>([]);
  const [isChampionModalOpen, setIsChampionModalOpen] = useState(false);

  useEffect(() => {
    const gameCode = isAov ? 'AOV' : (game.id || '').toUpperCase();
    if (isAov && Array.isArray(aovHeroesFallback) && aovHeroesFallback.length > 0) {
      setChampionsList(aovHeroesFallback);
    } else if (isValorant && Array.isArray(VALORANT_AGENTS_DATA) && VALORANT_AGENTS_DATA.length > 0) {
      setChampionsList(VALORANT_AGENTS_DATA);
    }

    fetch(`/api/champions?game=${gameCode}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setChampionsList(data);
        } else if (isValorant) {
          fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=vi-VN')
            .then((r) => r.json())
            .then((valData) => {
              if (valData?.status === 200 && Array.isArray(valData?.data)) {
                const mapped = valData.data
                  .filter((a: any) => a.isPlayableCharacter !== false)
                  .map((a: any) => ({
                    id: a.displayName,
                    uuid: a.uuid,
                    name: a.displayName,
                    title: a.role?.displayName || 'Đặc vụ',
                    imageUrl: a.displayIconSmall || a.displayIcon,
                    displayIcon: a.displayIcon,
                    fullPortrait: a.fullPortrait || a.bustPortrait,
                    tags: [a.role?.displayName || 'Đặc vụ'],
                    role: a.role ? { name: a.role.displayName, description: a.role.description } : null,
                    description: a.description,
                    info: {
                      difficulty: a.role?.displayName === 'Đối đầu' ? 7 : 5,
                      attack: a.role?.displayName === 'Đối đầu' ? 9 : 6,
                      magic: a.role?.displayName === 'Khởi tranh' ? 8 : 4,
                      defense: a.role?.displayName === 'Hộ vệ' ? 9 : 5,
                    },
                  }));
                setChampionsList(mapped);
              }
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        console.error('Failed to load champions:', err);
        if (isValorant) {
          fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=vi-VN')
            .then((r) => r.json())
            .then((valData) => {
              if (valData?.status === 200 && Array.isArray(valData?.data)) {
                const mapped = valData.data
                  .filter((a: any) => a.isPlayableCharacter !== false)
                  .map((a: any) => ({
                    id: a.displayName,
                    uuid: a.uuid,
                    name: a.displayName,
                    title: a.role?.displayName || 'Đặc vụ',
                    imageUrl: a.displayIconSmall || a.displayIcon,
                    displayIcon: a.displayIcon,
                    fullPortrait: a.fullPortrait || a.bustPortrait,
                    tags: [a.role?.displayName || 'Đặc vụ'],
                    role: a.role ? { name: a.role.displayName, description: a.role.description } : null,
                    description: a.description,
                    info: {
                      difficulty: a.role?.displayName === 'Đối đầu' ? 7 : 5,
                      attack: a.role?.displayName === 'Đối đầu' ? 9 : 6,
                      magic: a.role?.displayName === 'Khởi tranh' ? 8 : 4,
                      defense: a.role?.displayName === 'Hộ vệ' ? 9 : 5,
                    },
                  }));
                setChampionsList(mapped);
              }
            })
            .catch(() => {});
        }
      });
  }, [isAov, isValorant, game.id]);

  const boosterChampions: string[] = useMemo(() => {
    if (!assignedBooster) return [];
    return (
      assignedBooster.booster_info?.service_settings?.playingChampions ||
      assignedBooster.playingChampions ||
      assignedBooster.service_settings?.playingChampions ||
      []
    );
  }, [assignedBooster]);

  // 5. States cho Mã giảm giá, Phí sàn & Submit
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [platformFeePercent, setPlatformFeePercent] = useState<number>(5);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // States cho xử lý Số dư ví không đủ & Nạp tiền thông minh
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isInsufficientModalOpen, setIsInsufficientModalOpen] = useState(false);
  const [insufficientDetails, setInsufficientDetails] = useState<{
    requiredAmount: number;
    currentBalance: number;
    missingAmount: number;
  }>({ requiredAmount: 0, currentBalance: 0, missingAmount: 0 });
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositAmountPreset, setDepositAmountPreset] = useState<number>(0);
  const [directCheckoutOrder, setDirectCheckoutOrder] = useState<{
    orderId: string;
    orderCode?: string;
    bankInfo?: { bankId: string; bankName?: string; accountNo: string; accountName: string } | null;
  } | null>(null);

  // Đồng bộ thông tin User từ localStorage và cập nhật số dư
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('user');
      if (stored) {
        try {
          setCurrentUser(JSON.parse(stored));
        } catch {}
      }
    }
  }, []);

  const handleDepositSuccess = (newBalance: number) => {
    if (currentUser) {
      const updated = { ...currentUser, wallet_balance: newBalance };
      setCurrentUser(updated);
      localStorage.setItem('user', JSON.stringify(updated));
    }
    setIsDepositModalOpen(false);
    toast.success('Nạp tiền thành công!', {
      description: `Số dư mới: ${newBalance.toLocaleString('vi-VN')} đ. Bạn có thể bấm "Đặt Cày Ngay" để hoàn tất đơn hàng.`,
      duration: 6000,
    });
  };

  // Helper lấy token
  const getHeaders = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  // Chuyển hướng nếu khách truy cập gói cũ "duo-boost" sang "rank-boost" hoặc gói đã ngừng cung cấp
  useEffect(() => {
    const slugLower = (serviceSlug || '').toLowerCase().trim();
    if (slugLower === 'duo-boost') {
      router.replace(`/services/${gameId}/rank-boost${boosterQuery ? `?booster=${boosterQuery}` : ''}`);
    } else if (slugLower === 'battle-pass' || slugLower === 'duo-stack-team') {
      router.replace(`/services/${gameId}`);
    }
  }, [serviceSlug, gameId, boosterQuery, router]);

  // Lắng nghe phím ESC & Khóa cuộn trang khi mở bất kỳ Modal nào trên PC
  useEffect(() => {
    const isAnyModalOpen = isRankModalOpen || isServerModalOpen || isBoosterModalOpen;
    if (!isAnyModalOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isBoosterModalOpen) {
          setIsBoosterModalOpen(false);
        }
        if (isRankModalOpen) {
          setIsRankModalOpen(false);
        }
        if (isServerModalOpen) {
          setIsServerModalOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isRankModalOpen, isServerModalOpen, isBoosterModalOpen]);

  // Fetch phí sàn từ cấu hình hệ thống
  useEffect(() => {
    fetch('/api/settings/platform-fee')
      .then((res) => res.json())
      .then((data) => {
        if (typeof data?.fee === 'number') {
          setPlatformFeePercent(data.fee);
        }
      })
      .catch(() => { });
  }, []);

  // Fetch danh sách booster của game để khách chọn nếu muốn (lọc theo service)
  useEffect(() => {
    fetch(`/api/boosters?game=${encodeURIComponent(game.id.toUpperCase())}&service=${encodeURIComponent(activeServiceSlug)}&onlineOnly=true`)
      .then((res) => res.json())
      .then((data) => {
        const list = data.boosters || [];
        setBoosterList(list);

        // Nếu khách hàng vào trang tự nhiên (không chỉ định qua query URL)
        // và đang ở chế độ Ghép Nhanh Tự Động, tự động random chọn 1 booster phù hợp
        if (!cleanBoosterUsername && !isManualSelectBooster && list.length > 0) {
          const randomIndex = Math.floor(Math.random() * list.length);
          const picked = list[randomIndex];
          setAssignedBooster({
            user: picked,
            boosterData: picked.boosterProfile || picked.booster_info || picked,
          });
          setIsManualSelectBooster(false);
        }
      })
      .catch(() => { });
  }, [game.id, activeServiceSlug, cleanBoosterUsername]);

  // Nếu có query booster, fetch thông tin booster đó
  useEffect(() => {
    if (!cleanBoosterUsername) return;
    setLoadingBooster(true);
    fetch(`/api/boosters/${encodeURIComponent(cleanBoosterUsername)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) {
          setAssignedBooster(data);
          setIsManualSelectBooster(true);
        }
      })
      .catch(() => { })
      .finally(() => setLoadingBooster(false));
  }, [cleanBoosterUsername]);

  // Khi đổi Booster, chỉ gỡ mã nếu đang áp mã riêng của Booster cũ mà Booster mới không sở hữu mã đó
  const syncCouponOnBoosterChange = (nextBoosterData: any) => {
    if (!appliedCoupon?.isBooster) return;
    const nextCoupon = nextBoosterData?.service_settings?.coupon;
    const currentCode = String(appliedCoupon?.code || '').toUpperCase();
    if (!nextCoupon?.isActive || String(nextCoupon?.code || '').toUpperCase() !== currentCode) {
      setAppliedCoupon(null);
      setCouponCode('');
    }
  };

  // Đổi ngẫu nhiên booster khác trong chế độ Ghép Nhanh Tự Động
  const handleRandomRerollBooster = () => {
    if (boosterList.length === 0) {
      toast.info('Hiện chưa có Booster nào sẵn sàng cho dịch vụ này.');
      return;
    }
    if (boosterList.length === 1) {
      toast.info('Hiện tại chỉ có 1 Booster sẵn sàng cho dịch vụ này.');
      return;
    }

    const currentId = assignedBooster?.user?._id || assignedBooster?._id;
    const others = boosterList.filter((b) => b._id !== currentId);
    const pool = others.length > 0 ? others : boosterList;
    const randomIndex = Math.floor(Math.random() * pool.length);
    const picked = pool[randomIndex];
    const nextBoosterData = picked.boosterProfile || picked.booster_info || picked;

    setAssignedBooster({
      user: picked,
      boosterData: nextBoosterData,
    });
    setIsManualSelectBooster(false);
    syncCouponOnBoosterChange(nextBoosterData);
    toast.success(`Đã tự động ghép: @${picked.username}!`);
  };

  // Xử lý chọn Booster từ Modal
  const handleSelectBooster = (booster: any) => {
    const nextBoosterData = booster.boosterProfile || booster.booster_info || booster;
    setAssignedBooster({
      user: booster,
      boosterData: nextBoosterData,
    });
    setIsManualSelectBooster(true);
    syncCouponOnBoosterChange(nextBoosterData);
    toast.success(`Đã chọn Booster @${booster.username}!`);
    setIsBoosterModalOpen(false);
  };

  // Hệ số Gain cấu hình chuẩn xác theo yêu cầu người dùng (Liên Quân tính theo bậc/sao, không dùng LP Gain)
  const lpMultiplier = useMemo(() => {
    if (isAov) return 1.0;
    const opt = activeGainOptions.find((o) => o.id === lpGain);
    return opt ? opt.multiplier : 1.0;
  }, [isAov, activeGainOptions, lpGain]);

  // Point Boost Calculation Helpers
  const pointUnit = isValorant ? 'RR' : isAov ? 'Sao' : 'LP';
  const selectedPointTierObj = useMemo(() => {
    return pointTiers.find((t) => t.id === selectedPointSegment) || pointTiers[0];
  }, [pointTiers, selectedPointSegment]);

  // Khoảng RR hợp lệ cho Valorant theo phân khúc hoặc theo kết quả check tài khoản Riot
  const valorantActiveRange = useMemo(() => {
    if (!isValorant || !isPointBoost) return null;
    const isVerifiedEligible = Boolean(
      checkedAccount && ['IMMORTAL', 'RADIANT'].includes(String(checkedAccount.tier || '').toUpperCase())
    );
    if (isVerifiedEligible && checkedAccount) {
      const resolved = resolveValorantPointBracket(checkedAccount.lp, valorantMaxRR);
      return {
        min: resolved.minPoint,
        max: resolved.maxPoint,
        lockedSegmentId: resolved.segmentId,
      };
    }
    const range = getValorantBracketRange(selectedPointSegment, valorantMaxRR);
    return {
      min: range.minPoint,
      max: range.maxPoint,
      lockedSegmentId: null,
    };
  }, [isValorant, isPointBoost, checkedAccount, valorantMaxRR, selectedPointSegment]);

  // Helper chọn phân khúc sao/điểm (tự động set mốc sao hợp lý cho phân khúc Cao Thủ+ Liên Quân hoặc chọn rank lẻ)
  const handleSelectPointSegment = (tier: PointBoostTierSegment) => {
    if (isRiotGame && !isAov && checkedAccount) {
      const syncedTier = String(checkedAccount.tier || '').toUpperCase();
      if (isValorant && ['IMMORTAL', 'RADIANT'].includes(syncedTier)) {
        const resolved = resolveValorantPointBracket(checkedAccount.lp, valorantMaxRR);
        if (tier.id !== resolved.segmentId) {
          toast.info(
            `Tài khoản hiện có ${checkedAccount.lp} RR — phân khúc đã được tự động khóa vào khoảng [${resolved.minPoint} – ${resolved.maxPoint} RR]. Để chọn phân khúc khác, vui lòng kiểm tra tài khoản khác.`
          );
          return;
        }
      } else if (['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(syncedTier)) {
        const lockedSegmentId = syncedTier.toLowerCase();
        if (tier.id !== lockedSegmentId) {
          toast.info(
            `Phân khúc hiện tại đã được khóa theo kết quả xác thực Riot (${checkedAccount.tierVi || syncedTier}). Để đổi tài khoản khác, vui lòng kiểm tra lại Riot ID ở trên.`
          );
          return;
        }
      }
    }

    setSelectedPointSegment(tier.id);
    if (isValorant) {
      const range = getValorantBracketRange(tier.id, valorantMaxRR);
      const defaultStart =
        tier.id === 'immortal1_2' ? 40 : tier.id === 'immortal2_3' ? 120 : 240;
      const defaultEnd =
        tier.id === 'immortal1_2'
          ? 100
          : tier.id === 'immortal2_3'
            ? 200
            : Math.min(400, range.maxPoint);
      setCurrentPoints(defaultStart);
      setDesiredPoints(defaultEnd);
      return;
    }
    if (!isAov) return;
    const aovTier = AOV_STAR_TIERS.find((t) => t.id === tier.id);
    if (!aovTier) return;
    if (aovTier.isHighEloRange) {
      const minS = aovTier.minStar ?? 0;
      const maxS = aovTier.maxStar != null ? aovTier.maxStar : minS + 10;
      setCurrentPoints(minS);
      setDesiredPoints(maxS === minS ? minS + 10 : maxS);
    } else {
      const steps = getAovOddStarStepsForSegment(tier.id);
      if (steps.length > 0 && !steps.some((s) => s.id === aovOddStartStepId)) {
        const defaultStep = steps[Math.floor(steps.length / 2)] || steps[0];
        setAovOddStartStepId(defaultStep.id);
        const maxStars = defaultStep.starsPerDivision || 5;
        setAovOddCurrentStarsInDiv(Math.min(3, maxStars));
      }
    }
  };

  const aovOddAvailableSteps = useMemo(() => {
    if (!isAov || isSelectedAovHighStar) return [];
    return getAovOddStarStepsForSegment(selectedPointSegment);
  }, [isAov, isSelectedAovHighStar, selectedPointSegment]);

  const aovOddStartStep = useMemo(() => {
    return (
      aovOddAvailableSteps.find((s) => s.id === aovOddStartStepId) ||
      aovOddAvailableSteps[0] ||
      activeRankSteps[0]
    );
  }, [aovOddAvailableSteps, aovOddStartStepId, activeRankSteps]);

  const aovOddTiersInSegment = useMemo(() => {
    const tiers: { tier: string; name: string; icon: string; image: string }[] = [];
    const tierMeta: Record<string, { name: string; icon: string; image: string }> = {
      BRONZE: { name: 'Đồng', icon: '🥉', image: AOV_RANK_IMAGES.BRONZE },
      SILVER: { name: 'Bạc', icon: '🥈', image: AOV_RANK_IMAGES.SILVER },
      GOLD: { name: 'Vàng', icon: '🥇', image: AOV_RANK_IMAGES.GOLD },
      PLATINUM: { name: 'Bạch Kim', icon: '💎', image: AOV_RANK_IMAGES.PLATINUM },
      DIAMOND: { name: 'Kim Cương', icon: '🔷', image: AOV_RANK_IMAGES.DIAMOND },
      VETERAN: { name: 'Tinh Anh', icon: '🔮', image: AOV_RANK_IMAGES.VETERAN },
    };

    for (const s of aovOddAvailableSteps) {
      if (!tiers.some((t) => t.tier === s.tier)) {
        tiers.push({
          tier: s.tier,
          ...(tierMeta[s.tier] || { name: s.tier, icon: '🛡️', image: s.image }),
        });
      }
    }
    return tiers;
  }, [aovOddAvailableSteps]);

  const aovOddDivisionsForCurrentTier = useMemo(() => {
    return aovOddAvailableSteps.filter((s) => s.tier === aovOddStartStep.tier);
  }, [aovOddAvailableSteps, aovOddStartStep.tier]);

  const aovOddTargetRank = useMemo(() => {
    if (!isAov || isSelectedAovHighStar || !aovOddStartStep) return null;
    return calculateAovOddStarTargetRank(
      aovOddStartStep.id,
      aovOddCurrentStarsInDiv,
      aovOddStarsToAdd
    );
  }, [isAov, isSelectedAovHighStar, aovOddStartStep, aovOddCurrentStarsInDiv, aovOddStarsToAdd]);

  // Cấu hình dịch vụ riêng của Booster nếu khách đã chỉ định
  const boosterSettings =
    assignedBooster?.service_settings ||
    assignedBooster?.booster_info?.service_settings ||
    assignedBooster?.boosterData?.service_settings ||
    assignedBooster?.boosterData?.booster_info?.service_settings;

  const isSameGameCode = (code?: string) => {
    const c = (code || '').toUpperCase();
    const g = (game.id || '').toUpperCase();
    if (c === g) return true;
    if (g === 'LOL' && (c === 'LMHT' || c === 'LEAGUE')) return true;
    if (g === 'AOV' && ['LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes(c)) return true;
    if (g === 'TFT' && c === 'DTCL') return true;
    return false;
  };

  const matchingBoosterRankService = useMemo(() => {
    if (!assignedBooster) return null;
    const customList = boosterSettings?.customServices || [];
    return (
      customList.find(
        (s: any) =>
          isSameGameCode(s.gameCode) &&
          (s.serviceType === 'rank-boost' || s.slug === 'rank-boost')
      ) || null
    );
  }, [assignedBooster, boosterSettings, game.id]);

  const matchingBoosterStarService = useMemo(() => {
    if (!assignedBooster) return null;
    const customList = boosterSettings?.customServices || [];
    return (
      customList.find(
        (s: any) =>
          isSameGameCode(s.gameCode) &&
          (s.serviceType === 'net-wins' || s.slug === 'net-wins')
      ) || null
    );
  }, [assignedBooster, boosterSettings, game.id]);

  const matchingBoosterService = useMemo(() => {
    if (!assignedBooster) return null;
    if (isPointBoost) return matchingBoosterStarService;
    if (activeServiceSlug === 'rank-boost') return matchingBoosterRankService;
    const customList = boosterSettings?.customServices || [];
    const targetSlug = slugifyServiceName(activeServiceSlug, 'custom');
    return (
      customList.find((s: any) => {
        if (!isSameGameCode(s.gameCode)) return false;
        const sSlug = slugifyServiceName(s.slug || s.serviceType || s.name || '', 'custom');
        return (
          s.serviceType === activeServiceSlug ||
          s.slug === activeServiceSlug ||
          sSlug === targetSlug
        );
      }) || null
    );
  }, [
    assignedBooster,
    boosterSettings,
    game.id,
    activeServiceSlug,
    isPointBoost,
    matchingBoosterRankService,
    matchingBoosterStarService,
  ]);

  // Tìm cấu hình gói tùy chỉnh từ Booster đang chọn, danh sách Booster khả dụng hoặc Template mặc định
  const resolvedCustomServiceDef = useMemo(() => {
    if (!isCustomService) return null;
    if (matchingBoosterService) return matchingBoosterService;

    const targetSlug = slugifyServiceName(serviceSlug, 'custom');
    for (const b of boosterList) {
      const bServices =
        b?.service_settings?.customServices ||
        b?.booster_info?.service_settings?.customServices ||
        [];
      const found = bServices.find((s: any) => {
        if (!isSameGameCode(s.gameCode) || s.isActive === false) return false;
        const sSlug = slugifyServiceName(s.slug || s.serviceType || s.name || '', 'custom');
        return s.slug === serviceSlug || s.serviceType === serviceSlug || sSlug === targetSlug;
      });
      if (found) return found;
    }

    if (serviceMeta) {
      return {
        ...serviceMeta,
        price: serviceMeta.defaultPrice,
      };
    }

    return serviceDef;
  }, [isCustomService, matchingBoosterService, boosterList, serviceSlug, serviceMeta, serviceDef]);

  const activeCustomConfig = useMemo(
    () => resolveCustomServiceConfig(resolvedCustomServiceDef || { slug: serviceSlug }),
    [resolvedCustomServiceDef, serviceSlug]
  );

  const isDuoIngameCustom = isCustomService && activeCustomConfig.playMode === 'DUO_INGAME';
  const isLolKeoRank =
    (game.id || '').toLowerCase() === 'lol' && (serviceSlug || '').toLowerCase().trim() === 'keo-rank';
  const [keoRankMode, setKeoRankMode] = useState<'UNIT' | 'BY_RANK'>('UNIT');
  const [keoRankFromTier, setKeoRankFromTier] = useState<string>('BRONZE');
  const [keoRankToTier, setKeoRankToTier] = useState<string>('MASTER');
  const [keoRankPolicyAccepted, setKeoRankPolicyAccepted] = useState<boolean>(false);
  const isSlotCamAcc = (serviceSlug || '').toLowerCase().trim() === 'slot-cam-acc';
  const isAovTopTuong = isAov && (serviceSlug || '').toLowerCase().trim() === 'top-tuong';
  const [topCurrentRank, setTopCurrentRank] = useState('Vàng III (1 sao)');
  const [topCurrentPower, setTopCurrentPower] = useState('');
  const [topTargetBadge, setTopTargetBadge] = useState('top-100-thanh-pho');
  const [topProofImage, setTopProofImage] = useState('');
  const [isUploadingTopProof, setIsUploadingTopProof] = useState(false);

  const handleUploadTopProof = async (file: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ảnh vượt quá 5MB, vui lòng chọn ảnh nhẹ hơn.');
      return;
    }
    setIsUploadingTopProof(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'order-proofs');
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`${API_BASE_URL}/api/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data?.url) {
        setTopProofImage(data.url);
        toast.success('Đã tải ảnh xác minh thông số thành công!');
      } else {
        toast.error(data?.message || 'Không thể tải ảnh lên lúc này.');
      }
    } catch {
      toast.error('Lỗi kết nối khi tải ảnh lên.');
    } finally {
      setIsUploadingTopProof(false);
    }
  };
  const isForcedPerUnitSlug = ['keo-rank', 'slot-cam-acc', 'slot-cung'].includes(
    (serviceSlug || '').toLowerCase().trim()
  );
  const effectiveCustomPricingType = isForcedPerUnitSlug
    ? 'PER_UNIT'
    : resolvedCustomServiceDef?.pricingType || 'PER_UNIT';

  const customPricePerMatch = useMemo(() => {
    if (!isCustomService) return 0;
    const cfgPrice = Number(activeCustomConfig.pricePerMatch || 0);
    if (cfgPrice > 0) return cfgPrice;
    const fallback = Number((resolvedCustomServiceDef as any)?.price || serviceDef.defaultPrice || 0);
    return activeCustomConfig.unitKind !== 'HOUR' ? fallback : 0;
  }, [isCustomService, activeCustomConfig, resolvedCustomServiceDef, serviceDef.defaultPrice]);

  const customPricePerHour = useMemo(() => {
    if (!isCustomService) return 0;
    const cfgPrice = Number(activeCustomConfig.pricePerHour || 0);
    if (cfgPrice > 0) return cfgPrice;
    const fallback = Number((resolvedCustomServiceDef as any)?.price || serviceDef.defaultPrice || 0);
    return activeCustomConfig.unitKind === 'HOUR' ? fallback : 0;
  }, [isCustomService, activeCustomConfig, resolvedCustomServiceDef, serviceDef.defaultPrice]);

  // Đồng bộ chế độ Trận/Giờ và biên số lượng hợp lệ
  useEffect(() => {
    if (!isCustomService) return;
    if (customUnitMode === 'MATCH' && customPricePerMatch <= 0 && customPricePerHour > 0) {
      setCustomUnitMode('HOUR');
    } else if (customUnitMode === 'HOUR' && customPricePerHour <= 0 && customPricePerMatch > 0) {
      setCustomUnitMode('MATCH');
    }
  }, [isCustomService, customUnitMode, customPricePerMatch, customPricePerHour]);

  useEffect(() => {
    if (!isCustomService) return;
    const minQ = Math.max(1, activeCustomConfig.minQuantity || 1);
    const maxQ =
      customUnitMode === 'HOUR'
        ? 24
        : Math.max(20, activeCustomConfig.maxQuantity || 30);
    setCustomQuantity((prev) => Math.min(maxQ, Math.max(minQ, prev)));
  }, [isCustomService, customUnitMode, activeCustomConfig]);

  // Tính toán cày theo Sao Liên Quân (hỗ trợ cả Sao lẻ dưới Cao Thủ và lũy tiến Cao Thủ+)
  const aovStarCalc = useMemo(() => {
    if (!isAov) return null;
    if (!isSelectedAovHighStar) {
      return calculateAovOddStarBoost({
        startStepId: aovOddStartStep.id,
        currentStarsInDiv: aovOddCurrentStarsInDiv,
        starsToAdd: aovOddStarsToAdd,
        boosterTierRates: matchingBoosterStarService?.tierRates,
      });
    }
    return calculateAovStarBoost({
      selectedSegmentId: selectedPointSegment,
      currentStars: currentPoints,
      desiredStars: desiredPoints,
      boosterTierRates: matchingBoosterStarService?.tierRates,
    });
  }, [
    isAov,
    isSelectedAovHighStar,
    selectedPointSegment,
    aovOddStartStep.id,
    aovOddCurrentStarsInDiv,
    aovOddStarsToAdd,
    currentPoints,
    desiredPoints,
    matchingBoosterStarService,
  ]);

  const segmentRate = useMemo(() => {
    if (isAov) {
      return resolveAovStarRate(selectedPointSegment, matchingBoosterStarService?.tierRates);
    }
    if (matchingBoosterService?.tierRates?.[selectedPointSegment]) {
      return Number(matchingBoosterService.tierRates[selectedPointSegment]);
    }
    if (matchingBoosterService?.price && matchingBoosterService.price > 0) {
      return Number(matchingBoosterService.price);
    }
    return selectedPointTierObj?.defaultPrice || (isValorant ? 5000 : 1000);
  }, [isAov, matchingBoosterStarService, matchingBoosterService, selectedPointSegment, selectedPointTierObj, isValorant]);

  const boosterStandardConfig = boosterSettings?.standardConfig;
  const boosterMultiplier = boosterStandardConfig?.rankPriceMultiplier || 1.0;
  const effectiveRankMultiplier = isAov
    ? Number(matchingBoosterRankService?.multiplier || 1.0)
    : assignedBooster
      ? boosterMultiplier
      : 1.0;
  const boosterAddonsConfig =
    assignedBooster?.addonsConfig ||
    boosterSettings?.addonsConfig ||
    boosterStandardConfig?.addonsConfig;

  // Ưu tiên stepOverrides gắn riêng với dịch vụ của game đó (tránh ghi đè chéo bảng giá LOL sang AOV/Valorant)
  const boosterStepOverrides = useMemo(() => {
    const serviceOverrides = matchingBoosterRankService?.stepOverrides;
    if (isAov || isValorant) {
      return serviceOverrides && Object.keys(serviceOverrides).length > 0 ? serviceOverrides : undefined;
    }
    const globalOverrides =
      boosterSettings?.stepOverrides || boosterStandardConfig?.stepOverrides;
    if (serviceOverrides && Object.keys(serviceOverrides).length > 0) {
      return { ...(globalOverrides || {}), ...serviceOverrides };
    }
    return globalOverrides;
  }, [isAov, isValorant, matchingBoosterRankService, boosterSettings, boosterStandardConfig]);

  // Cấu hình chi tiết từng addon (Ưu tiên cấu hình thực tế từ Booster)
  const scheduleCfg = boosterAddonsConfig?.schedule || { enabled: true, percent: 20 };
  const specificRoleCfg = boosterAddonsConfig?.specificRole || { enabled: true, percent: 25 };
  const specificChampsCfg = boosterAddonsConfig?.specificChamps || { enabled: true, percent: 30 };
  const livestreamCfg = boosterAddonsConfig?.livestream || { enabled: true, fee: 349000 };
  const flashCfg = boosterAddonsConfig?.flash || { enabled: true, percent: 35 };
  const duoCfg = boosterAddonsConfig?.duo || { enabled: true, percent: 50 };

  // Đơn giá mỗi trận cho Cày Theo Số Trận (Matches) hoặc Gói Tùy Chỉnh
  const unitPrice = useMemo(() => {
    if (isCustomService) {
      if (effectiveCustomPricingType !== 'FIXED') {
        if (customUnitMode === 'HOUR' && customPricePerHour > 0) return customPricePerHour;
        if (customUnitMode === 'MATCH' && customPricePerMatch > 0) return customPricePerMatch;
      }
      if (assignedBooster && typeof matchingBoosterService?.price === 'number' && matchingBoosterService.price > 0) {
        return matchingBoosterService.price;
      }
      if (typeof (resolvedCustomServiceDef as any)?.price === 'number' && (resolvedCustomServiceDef as any).price > 0) {
        return Number((resolvedCustomServiceDef as any).price);
      }
      return serviceDef.defaultPrice || 15000;
    }
    if (assignedBooster && typeof matchingBoosterService?.price === 'number' && matchingBoosterService.price > 0) {
      return matchingBoosterService.price;
    }
    return serviceDef.defaultPrice || 35000;
  }, [
    assignedBooster,
    matchingBoosterService?.price,
    isCustomService,
    customUnitMode,
    customPricePerHour,
    customPricePerMatch,
    resolvedCustomServiceDef,
    serviceDef.defaultPrice,
  ]);

  // Đơn giá mỗi trận cơ bản cho Phân Hạng Đầu Mùa (Placements)
  const placementUnitPrice = useMemo(() => {
    if (assignedBooster && typeof matchingBoosterService?.price === 'number' && matchingBoosterService.price > 0) {
      return matchingBoosterService.price;
    }
    return serviceDef.defaultPrice || 30000;
  }, [assignedBooster, matchingBoosterService?.price, serviceDef.defaultPrice]);

  // Lấy đơn giá / 1 trận phân hạng theo mức Rank mùa trước (hỗ trợ Booster override từng rank chi tiết)
  const getPlacementTierPrice = useCallback(
    (tierKey: string) => {
      // 1. Kiểm tra Booster có cấu hình giá riêng cho bậc rank này trong stepOverrides không
      const boosterOverride =
        matchingBoosterService?.stepOverrides?.[tierKey] ??
        boosterStepOverrides?.[tierKey];
      if (assignedBooster && typeof boosterOverride === 'number' && boosterOverride > 0) {
        return boosterOverride;
      }

      // 2. Nếu Booster có đơn giá cơ bản và áp hệ số
      const activePlacementTiers = getPlacementTiers(game.id);
      const tierDef = activePlacementTiers.find((t) => t.id === tierKey) || LOL_PLACEMENT_TIERS.find((t) => t.id === tierKey);
      const mult = tierDef?.multiplier ?? PLACEMENT_TIER_MULTIPLIERS[tierKey] ?? 1.0;
      if (assignedBooster && typeof matchingBoosterService?.price === 'number' && matchingBoosterService.price > 0) {
        return Math.round(matchingBoosterService.price * mult);
      }

      // 3. Mặc định theo hệ thống
      return tierDef?.defaultPrice ?? Math.round((serviceDef.defaultPrice || 30000) * mult);
    },
    [assignedBooster, matchingBoosterService, boosterStepOverrides, serviceDef.defaultPrice, game.id]
  );

  // Đơn giá thực tế theo mức Rank mùa trước đã chọn
  const placementEffectivePricePerMatch = useMemo(() => {
    return getPlacementTierPrice(previousSeasonRank);
  }, [getPlacementTierPrice, previousSeasonRank]);

  // Tỷ lệ cọc giữ chỗ: Ưu tiên tỷ lệ booster cấu hình riêng cho gói này, nếu không thì lấy mặc định theo dịch vụ
  const effectiveDepositPercent = useMemo(() => {
    if (assignedBooster && typeof matchingBoosterService?.depositPercent === 'number' && matchingBoosterService.depositPercent > 0) {
      return Number(matchingBoosterService.depositPercent);
    }
    if (isMatches || isPlacements) {
      return serviceDef.depositPercent || 100;
    }
    return serviceDef.depositPercent || (isPointBoost ? 30 : 100);
  }, [assignedBooster, matchingBoosterService?.depositPercent, serviceDef.depositPercent, isMatches, isPlacements, isPointBoost]);

  // Tính toán bảng giá (Hỗ trợ Cày Theo Số Trận, Phân Hạng Đầu Mùa, Cày Điểm RR/LP/Sao, Chuỗi Thăng Hạng và Cày Bậc Rank)
  const calculation = useMemo(() => {
    if (isPromotion) {
      const basePromoPrice =
        assignedBooster?.stepOverrides?.[selectedPromo.id] ??
        matchingBoosterService?.stepOverrides?.[selectedPromo.id] ??
        selectedPromo.defaultPrice;

      let addonPercentage = 0;
      let addonFlatFee = 0;
      if (addons.duo && duoCfg.enabled) addonPercentage += (duoCfg.percent ?? 50) / 100;
      if (addons.flash && flashCfg.enabled) addonPercentage += (flashCfg.percent ?? 35) / 100;
      if (addons.specificChamps && specificChampsCfg.enabled) addonPercentage += (specificChampsCfg.percent ?? 30) / 100;
      if (addons.specificRole && specificRoleCfg.enabled) addonPercentage += (specificRoleCfg.percent ?? 25) / 100;
      if (addons.schedule && scheduleCfg.enabled) addonPercentage += (scheduleCfg.percent ?? 20) / 100;
      if (addons.livestream && livestreamCfg.enabled) addonFlatFee += livestreamCfg.fee ?? 349000;

      const percentageAddons = Math.round(basePromoPrice * addonPercentage);
      const totalAddons = percentageAddons + addonFlatFee;
      const total = basePromoPrice + totalAddons;

      return {
        basePrice: basePromoPrice,
        stepsCount: 1,
        addonsCost: totalAddons,
        totalPrice: total,
        depositAmount: total,
        stepsBreakdown: [],
      };
    }

    if (isCoaching) {
      const hours = Math.max(1, coachingHours);
      const baseCoachingPrice = hours * unitPrice;
      const ratio = effectiveDepositPercent / 100;

      return {
        basePrice: baseCoachingPrice,
        stepsCount: hours,
        addonsCost: 0,
        totalPrice: baseCoachingPrice,
        depositAmount: Math.round(baseCoachingPrice * ratio),
        stepsBreakdown: [],
      };
    }

    if (isLeveling) {
      const levelsCount = Math.max(0, desiredLevel - currentLevel);
      const baseLevelingPrice = levelsCount * unitPrice;

      let addonPercentage = 0;
      let addonFlatFee = 0;
      if (addons.duo && duoCfg.enabled) addonPercentage += (duoCfg.percent ?? 50) / 100;
      if (addons.flash && flashCfg.enabled) addonPercentage += (flashCfg.percent ?? 35) / 100;
      if (addons.specificChamps && specificChampsCfg.enabled) addonPercentage += (specificChampsCfg.percent ?? 30) / 100;
      if (addons.specificRole && specificRoleCfg.enabled) addonPercentage += (specificRoleCfg.percent ?? 25) / 100;
      if (addons.schedule && scheduleCfg.enabled) addonPercentage += (scheduleCfg.percent ?? 20) / 100;
      if (addons.livestream && livestreamCfg.enabled) addonFlatFee += livestreamCfg.fee ?? 349000;

      const percentageAddons = Math.round(baseLevelingPrice * addonPercentage);
      const totalAddons = percentageAddons + addonFlatFee;
      const total = baseLevelingPrice + totalAddons;
      const ratio = effectiveDepositPercent / 100;

      return {
        basePrice: baseLevelingPrice,
        stepsCount: levelsCount,
        addonsCost: totalAddons,
        totalPrice: total,
        depositAmount: Math.round(total * ratio),
        stepsBreakdown: [],
      };
    }

    if (isCustomService) {
      const isByRankKeoRank = isLolKeoRank && keoRankMode === 'BY_RANK';
      const keoRankTierRes = isByRankKeoRank
        ? calculateKeoRankTierPrice(
            keoRankFromTier,
            keoRankToTier,
            activeCustomConfig.tierTransitionPrices,
          )
        : null;
      const isFixedCustom = effectiveCustomPricingType === 'FIXED';
      const qty = isByRankKeoRank ? 1 : isFixedCustom ? 1 : Math.max(1, customQuantity);
      const baseCustomPrice = isByRankKeoRank
        ? keoRankTierRes?.totalPrice || 0
        : qty * unitPrice;

      let addonPercentage = 0;
      let addonFlatFee = 0;
      if (!isDuoIngameCustom && !isSlotCamAcc && addons.duo && duoCfg.enabled) addonPercentage += (duoCfg.percent ?? 50) / 100;
      if (!isDuoIngameCustom && addons.flash && flashCfg.enabled) addonPercentage += (flashCfg.percent ?? 35) / 100;
      if (!activeCustomConfig.requireChampionSelect && addons.specificChamps && specificChampsCfg.enabled) {
        addonPercentage += (specificChampsCfg.percent ?? 30) / 100;
      }
      if (addons.specificRole && specificRoleCfg.enabled) addonPercentage += (specificRoleCfg.percent ?? 25) / 100;
      if (activeCustomConfig.allowSchedule !== false && addons.schedule && scheduleCfg.enabled) {
        addonPercentage += (scheduleCfg.percent ?? 20) / 100;
      }
      if (!isDuoIngameCustom && addons.livestream && livestreamCfg.enabled) {
        addonFlatFee += livestreamCfg.fee ?? 349000;
      }

      const percentageAddons = Math.round(baseCustomPrice * addonPercentage);
      const totalAddons = percentageAddons + addonFlatFee;
      const total = baseCustomPrice + totalAddons;
      const ratio = effectiveDepositPercent / 100;

      return {
        basePrice: baseCustomPrice,
        stepsCount: qty,
        addonsCost: totalAddons,
        totalPrice: total,
        depositAmount: Math.round(total * ratio),
        stepsBreakdown: [],
      };
    }

    if (isMatches) {
      const baseMatchesPrice = matchCount * unitPrice;

      let addonPercentage = 0;
      let addonFlatFee = 0;
      if (addons.duo && duoCfg.enabled) addonPercentage += (duoCfg.percent ?? 50) / 100;
      if (addons.flash && flashCfg.enabled) addonPercentage += (flashCfg.percent ?? 35) / 100;
      if (addons.specificChamps && specificChampsCfg.enabled) addonPercentage += (specificChampsCfg.percent ?? 30) / 100;
      if (addons.specificRole && specificRoleCfg.enabled) addonPercentage += (specificRoleCfg.percent ?? 25) / 100;
      if (addons.schedule && scheduleCfg.enabled) addonPercentage += (scheduleCfg.percent ?? 20) / 100;
      if (addons.livestream && livestreamCfg.enabled) addonFlatFee += livestreamCfg.fee ?? 349000;

      const percentageAddons = Math.round(baseMatchesPrice * addonPercentage);
      const totalAddons = percentageAddons + addonFlatFee;
      const total = baseMatchesPrice + totalAddons;
      const ratio = effectiveDepositPercent / 100;

      return {
        basePrice: baseMatchesPrice,
        stepsCount: matchCount,
        addonsCost: totalAddons,
        totalPrice: total,
        depositAmount: Math.round(total * ratio),
        stepsBreakdown: [],
      };
    }

    if (isPlacements) {
      const basePlacementPrice = placementMatches * placementEffectivePricePerMatch;

      let addonPercentage = 0;
      let addonFlatFee = 0;
      if (addons.duo && duoCfg.enabled) addonPercentage += (duoCfg.percent ?? 50) / 100;
      if (addons.flash && flashCfg.enabled) addonPercentage += (flashCfg.percent ?? 35) / 100;
      if (addons.specificChamps && specificChampsCfg.enabled) addonPercentage += (specificChampsCfg.percent ?? 30) / 100;
      if (addons.specificRole && specificRoleCfg.enabled) addonPercentage += (specificRoleCfg.percent ?? 25) / 100;
      if (addons.schedule && scheduleCfg.enabled) addonPercentage += (scheduleCfg.percent ?? 20) / 100;
      if (addons.livestream && livestreamCfg.enabled) addonFlatFee += livestreamCfg.fee ?? 349000;

      const percentageAddons = Math.round(basePlacementPrice * addonPercentage);
      const totalAddons = percentageAddons + addonFlatFee;
      const total = basePlacementPrice + totalAddons;
      const ratio = effectiveDepositPercent / 100;

      return {
        basePrice: basePlacementPrice,
        stepsCount: placementMatches,
        addonsCost: totalAddons,
        totalPrice: total,
        depositAmount: Math.round(total * ratio),
        stepsBreakdown: [],
      };
    }

    if (isPointBoost) {
      const rawPointPrice =
        isAov && aovStarCalc
          ? aovStarCalc.basePrice
          : Math.round(gainedPoints * segmentRate * lpMultiplier);
      let addonPercentage = 0;
      let addonFlatFee = 0;
      if (addons.duo && duoCfg.enabled) addonPercentage += (duoCfg.percent ?? 50) / 100;
      if (addons.flash && flashCfg.enabled) addonPercentage += (flashCfg.percent ?? 35) / 100;
      if (addons.specificChamps && specificChampsCfg.enabled) addonPercentage += (specificChampsCfg.percent ?? 30) / 100;
      if (addons.specificRole && specificRoleCfg.enabled) addonPercentage += (specificRoleCfg.percent ?? 25) / 100;
      if (addons.schedule && scheduleCfg.enabled) addonPercentage += (scheduleCfg.percent ?? 20) / 100;
      if (addons.livestream && livestreamCfg.enabled) addonFlatFee += livestreamCfg.fee ?? 349000;

      const percentageAddons = Math.round(rawPointPrice * addonPercentage);
      const totalAddons = percentageAddons + addonFlatFee;
      const total = rawPointPrice + totalAddons;
      const ratio = effectiveDepositPercent / 100;

      return {
        basePrice: rawPointPrice,
        stepsCount: gainedPoints,
        addonsCost: totalAddons,
        totalPrice: total,
        depositAmount: Math.round(total * ratio),
        stepsBreakdown: [],
      };
    }

    return calculateRankBoost({
      currentRankId,
      desiredRankId,
      rankSteps: activeRankSteps,
      lpGainMultiplier: lpMultiplier,
      addons,
      boosterPriceMultiplier: effectiveRankMultiplier,
      depositPercent: effectiveDepositPercent,
      stepOverrides: assignedBooster ? boosterStepOverrides : undefined,
      addonsConfig: assignedBooster ? boosterAddonsConfig : undefined,
    });
  }, [
    isMatches,
    isCustomService,
    effectiveCustomPricingType,
    isDuoIngameCustom,
    isLolKeoRank,
    keoRankMode,
    keoRankFromTier,
    keoRankToTier,
    activeCustomConfig,
    resolvedCustomServiceDef,
    customQuantity,
    matchCount,
    unitPrice,
    isPlacements,
    placementMatches,
    placementEffectivePricePerMatch,
    isPointBoost,
    isAov,
    aovStarCalc,
    gainedPoints,
    segmentRate,
    currentRankId,
    desiredRankId,
    activeRankSteps,
    lpMultiplier,
    addons,
    duoCfg,
    flashCfg,
    specificChampsCfg,
    specificRoleCfg,
    scheduleCfg,
    livestreamCfg,
    effectiveDepositPercent,
    isManualSelectBooster,
    assignedBooster,
    effectiveRankMultiplier,
    boosterStepOverrides,
    boosterAddonsConfig,
    isPromotion,
    selectedPromo,
    isLeveling,
    isCoaching,
    coachingHours,
    currentLevel,
    desiredLevel,
    matchingBoosterService,
  ]);

  // Tính giá sau khi áp dụng coupon và cộng phí dịch vụ hệ thống
  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;

    // 1. Nếu là Loyalty Voucher hoặc voucher có số tiền giảm cố định (VND)
    if (typeof appliedCoupon.discountAmount === 'number' && appliedCoupon.discountAmount > 0) {
      return Math.min(calculation.totalPrice, appliedCoupon.discountAmount);
    }
    if (appliedCoupon.type === 'FIXED' && typeof appliedCoupon.value === 'number') {
      return Math.min(calculation.totalPrice, appliedCoupon.value);
    }

    // 2. Nếu là voucher theo % (Booster coupon hoặc coupon hệ thống)
    const percent = appliedCoupon.discountPercent || (appliedCoupon.type === 'PERCENTAGE' ? appliedCoupon.value : 0);
    if (percent > 0) {
      const calcDiscount = Math.round((calculation.totalPrice * percent) / 100);
      if (appliedCoupon.maxDiscount && calcDiscount > appliedCoupon.maxDiscount) {
        return appliedCoupon.maxDiscount;
      }
      return calcDiscount;
    }

    return 0;
  }, [calculation.totalPrice, appliedCoupon]);

  const subtotalAfterDiscount = useMemo(() => {
    return Math.max(0, calculation.totalPrice - discountAmount);
  }, [calculation.totalPrice, discountAmount]);

  const serviceFee = useMemo(() => {
    if (platformFeePercent <= 0) return 0;
    return Math.round((subtotalAfterDiscount * platformFeePercent) / 100);
  }, [subtotalAfterDiscount, platformFeePercent]);

  const finalPrice = useMemo(() => {
    return subtotalAfterDiscount + serviceFee;
  }, [subtotalAfterDiscount, serviceFee]);

  const finalDeposit = useMemo(() => {
    const ratio = effectiveDepositPercent / 100;
    return Math.round(finalPrice * ratio);
  }, [finalPrice, effectiveDepositPercent]);

  // Rank Objects
  const currentRankObj = useMemo(() => {
    return activeRankSteps.find((r) => r.id === currentRankId) || activeRankSteps[0];
  }, [activeRankSteps, currentRankId]);

  const desiredRankObj = useMemo(() => {
    return activeRankSteps.find((r) => r.id === desiredRankId) || activeRankSteps[1] || activeRankSteps[0];
  }, [activeRankSteps, desiredRankId]);

  const currentRankIndex = useMemo(() => {
    return activeRankSteps.findIndex((r) => r.id === currentRankId);
  }, [activeRankSteps, currentRankId]);

  const desiredRankIndex = useMemo(() => {
    return activeRankSteps.findIndex((r) => r.id === desiredRankId);
  }, [activeRankSteps, desiredRankId]);

  // Server List theo game (Valorant dùng 7 cụm máy chủ chính thức, LMHT dùng 16 máy chủ, AoV dùng VN/TW/SEA)
  const activeServers = useMemo(() => {
    return getServersForGame(game.id);
  }, [game.id]);

  // Server Object
  const currentServerObj = useMemo(() => {
    return activeServers.find((s) => s.code === server) || activeServers[0];
  }, [activeServers, server]);

  // Account Type Object
  const currentAccountTypeObj = useMemo(() => {
    return activeAccountTypes.find((a) => a.id === accountType) || activeAccountTypes[0];
  }, [activeAccountTypes, accountType]);

  // Quy đổi tier/rank từ Riot API sang step trong activeRankSteps
  const resolveRiotRankStep = (rawTier?: string, rawRank?: string) => {
    const romanToNum: Record<string, string> = {
      I: '1',
      II: '2',
      III: '3',
      IV: '4',
      '1': '1',
      '2': '2',
      '3': '3',
      '4': '4',
    };

    const tierParts = String(rawTier || '').trim().split(/[\s_]+/).filter(Boolean);
    const baseTier = (tierParts[0] || 'UNRANKED').toUpperCase();
    const effectiveRawRank = String(rawRank || tierParts[1] || '').trim().toUpperCase();

    let stepId = '';
    if (baseTier === 'MASTER' || baseTier === 'RADIANT') {
      stepId = baseTier;
    } else if (baseTier !== 'UNRANKED' && baseTier !== 'UNRATED') {
      const defaultDiv = isValorant ? '1' : '4';
      const divNumber = romanToNum[effectiveRawRank] || defaultDiv;
      stepId = `${baseTier}_${divNumber}`;
    }

    return activeRankSteps.find((s) => s.id === stepId) || null;
  };

  // Rank hiện tại đã được xác thực & đồng bộ từ Riot Games API
  const syncedRiotRankStep = useMemo(() => {
    if (!isRiotGame || !checkedAccount) return null;
    return resolveRiotRankStep(checkedAccount.tier, checkedAccount.rank);
  }, [isRiotGame, checkedAccount, activeRankSteps, isValorant]);

  // Kiểm tra tài khoản đã check có đang là Unrated / Unranked hoặc chưa đủ Level mở khóa Xếp Hạng không
  const isCheckedAccountUnranked = Boolean(
    checkedAccount &&
      ['UNRATED', 'UNRANKED', ''].includes(String(checkedAccount.tier || '').toUpperCase().trim())
  );
  const minRequiredRankedLevel = checkedAccount?.minRankedLevel || (isValorant ? 20 : 30);
  const isCheckedAccountUnderLevel = Boolean(
    checkedAccount &&
      typeof checkedAccount.accountLevel === 'number' &&
      Number.isFinite(checkedAccount.accountLevel) &&
      checkedAccount.accountLevel < minRequiredRankedLevel
  );

  // Khóa chỉnh sửa thủ công Rank hiện tại sau khi đã kiểm tra & cập nhật từ Riot (kể cả khi Unrated / chưa đủ Level)
  const isCurrentRankLocked = Boolean(
    isRiotGame &&
      (isRankBoost || serviceSlug === 'rank-boost') &&
      (syncedRiotRankStep || isCheckedAccountUnranked || isCheckedAccountUnderLevel)
  );

  // Xử lý mở Modal chọn Rank
  const handleOpenRankModal = (target: 'CURRENT' | 'DESIRED') => {
    if (target === 'CURRENT' && isRiotGame && (isRankBoost || serviceSlug === 'rank-boost')) {
      if (!checkedAccount) {
        toast.info('Vui lòng nhập và kiểm tra thông tin tài khoản Riot ở ô bắt buộc trên để nhận diện Rank hiện tại!');
        const el = document.getElementById('riot-account-check-box');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (isCheckedAccountUnranked) {
        toast.warning(
          `Tài khoản ${checkedAccount.riotId} hiện chưa có Rank (${isValorant ? 'Unrated' : 'Unranked'}). Vui lòng chuyển sang gói Phân Hạng (5 Trận) hoặc kiểm tra tài khoản khác!`
        );
        const el = document.getElementById('riot-account-check-box');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (isCurrentRankLocked && syncedRiotRankStep) {
        toast.info(
          `Rank hiện tại đã được khóa theo kết quả xác thực Riot (${syncedRiotRankStep.label}). Để đổi tài khoản khác, vui lòng kiểm tra lại Riot ID ở trên.`
        );
        const el = document.getElementById('riot-account-check-box');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }

    setRankModalTarget(target);
    if (target === 'CURRENT') {
      // Nếu rank hiện tại >= rank mong muốn, tự động đưa temp về bậc thấp hơn rank mong muốn 1 nấc
      if (currentRankIndex >= desiredRankIndex) {
        const fallback = activeRankSteps[Math.max(0, desiredRankIndex - 1)];
        setTempTier(fallback.tier);
        setTempDivision(fallback.division || (isValorant ? '1' : 'IV'));
      } else {
        setTempTier(currentRankObj.tier);
        setTempDivision(currentRankObj.division || (isValorant ? '1' : 'IV'));
      }
    } else {
      // Nếu rank mong muốn <= rank hiện tại, tự động đưa temp về bậc cao hơn rank hiện tại 1 nấc
      if (desiredRankIndex <= currentRankIndex) {
        const fallback = activeRankSteps[Math.min(activeRankSteps.length - 1, currentRankIndex + 1)];
        setTempTier(fallback.tier);
        setTempDivision(fallback.division || (isValorant ? '1' : 'IV'));
      } else {
        setTempTier(desiredRankObj.tier);
        setTempDivision(desiredRankObj.division || (isValorant ? '1' : 'IV'));
      }
    }
    setIsRankModalOpen(true);
  };

  // Xử lý xác nhận chọn Rank từ Modal
  const handleConfirmRank = () => {
    const selectedRankId = getRankStepId(game.id, tempTier, tempDivision);
    const newIdx = findRankStepIndex(game.id, tempTier, tempDivision);

    if (newIdx === -1) {
      setIsRankModalOpen(false);
      return;
    }

    if (rankModalTarget === 'CURRENT') {
      if (isCurrentRankLocked && syncedRiotRankStep) {
        toast.warning(
          `Rank hiện tại đã được khóa theo kết quả xác thực Riot (${syncedRiotRankStep.label}) và không thể chỉnh sửa thủ công.`
        );
        setCurrentRankId(syncedRiotRankStep.id);
        setIsRankModalOpen(false);
        return;
      }
      // Validate: Rank hiện tại BẮT BUỘC phải thấp hơn Rank mong muốn
      if (newIdx >= desiredRankIndex) {
        toast.error(`Rank hiện tại (${activeRankSteps[newIdx].label}) phải thấp hơn Rank mong muốn (${desiredRankObj.label})!`);
        return;
      }
      setCurrentRankId(selectedRankId);
      toast.success(`Đã chọn Rank hiện tại: ${activeRankSteps[newIdx].label}`);
    } else {
      // Validate: Rank mong muốn BẮT BUỘC phải cao hơn Rank hiện tại
      if (newIdx <= currentRankIndex) {
        toast.error(`Rank mong muốn (${activeRankSteps[newIdx].label}) phải cao hơn Rank hiện tại (${currentRankObj.label})!`);
        return;
      }
      setDesiredRankId(selectedRankId);
      toast.success(`Đã chọn Rank mong muốn: ${activeRankSteps[newIdx].label}`);
    }

    setIsRankModalOpen(false);
  };

  // Áp dụng thông tin rank/điểm của tài khoản vào form booking theo đúng dịch vụ
  const applyAccountRankToService = (
    accountInfo: {
      tier: string;
      tierVi: string;
      rank: string;
      lp: number;
      cleanRankDisplay: string;
      fullName: string;
      queueName: string;
      overrideMaxRR?: number;
      accountLevel?: number | null;
      minRankedLevel?: number;
      lastSeasonRank?: string | null;
    },
    isSilent = false
  ) => {
    const {
      tier: rawTier,
      tierVi,
      rank: rawRank,
      lp: rawLp,
      cleanRankDisplay,
      fullName,
      queueName,
      overrideMaxRR,
      accountLevel,
      minRankedLevel,
      lastSeasonRank,
    } = accountInfo;

    // 0. DỊCH VỤ CÀY CẤP ĐỘ (LEVELING): Kiểm tra TRƯỚC guard mở khóa Xếp Hạng (chỉ nhận Level < 30 LMHT / < 20 Valorant)
    if (isLeveling) {
      if (typeof accountLevel === 'number' && Number.isFinite(accountLevel)) {
        if (accountLevel >= levelingMaxCap) {
          const errMsg = `Tài khoản ${fullName} hiện đã đạt Level ${accountLevel} (≥ Level ${levelingMaxCap}) — đã mở khóa Đấu Xếp Hạng! Vui lòng chuyển sang gói Phân Hạng hoặc Cày Rank.`;
          setAccountCheckError(errMsg);
          if (!isSilent) {
            toast.warning(`Tài khoản đã đạt Level ${accountLevel} (≥ ${levelingMaxCap}), không cần dùng gói Cày Cấp 1–${levelingMaxCap}!`);
          }
          return;
        }
        const safeStartLevel = Math.max(1, Math.min(levelingMaxCap - 1, Math.floor(accountLevel)));
        setAccountCheckError('');
        setCurrentLevel(safeStartLevel);
        setDesiredLevel((prev) => (prev <= safeStartLevel ? levelingMaxCap : Math.min(levelingMaxCap, prev)));
        if (!isSilent) {
          toast.success(`Đã nhận diện ${fullName} (Level ${safeStartLevel}). Đủ điều kiện Cày Cấp lên Level ${levelingMaxCap}!`);
        }
      } else {
        setAccountCheckError('');
      }
      return;
    }

    const reqLevel = minRankedLevel || (isValorant ? 20 : 30);
    if (typeof accountLevel === 'number' && Number.isFinite(accountLevel) && accountLevel < reqLevel) {
      const errMsg = `Tài khoản ${fullName} hiện mới đạt Level ${accountLevel} (chưa mở khóa Xếp Hạng, yêu cầu Level ${reqLevel}). Vui lòng sử dụng gói Cày Cấp ${reqLevel} trước!`;
      setAccountCheckError(errMsg);
      if (!isSilent) {
        toast.warning(`Tài khoản đang ở Level ${accountLevel}/${reqLevel} — chưa mở khóa Đấu Xếp Hạng!`);
      }
      return;
    }

    // 0. DỊCH VỤ PHÂN HẠNG (PLACEMENTS): Yêu cầu đủ Level & đang Unrated/Unranked
    if (isPlacements) {
      const isAccUnranked = ['UNRATED', 'UNRANKED', ''].includes(rawTier);
      if (isAccUnranked) {
        setAccountCheckError('');
        const activePlacementTiers = getPlacementTiers(game.id);
        const lastTierKey = lastSeasonRank ? lastSeasonRank.split(/\s+/)[0].toUpperCase() : '';
        if (lastTierKey && activePlacementTiers.some((t) => t.id === lastTierKey)) {
          setPreviousSeasonRank(lastTierKey);
        } else {
          setPreviousSeasonRank('UNRANKED');
        }
        if (!isSilent) {
          toast.success(`Tài khoản ${fullName} đủ điều kiện đánh Phân Hạng (5 Trận)!`);
        }
      } else {
        const errMsg = `Tài khoản ${fullName} đã có Rank mùa này (${cleanRankDisplay}). Vui lòng chuyển sang gói Cày Cấp Bậc Rank!`;
        setAccountCheckError(errMsg);
        if (!isSilent) {
          toast.warning(`Tài khoản đã phân hạng xong (${cleanRankDisplay}). Vui lòng chuyển sang gói Cày Cấp Bậc Rank!`);
        }
      }
      return;
    }

    // 0.5 DỊCH VỤ THĂNG HẠNG (PROMOTION - LMHT): Bắt buộc tài khoản đang ở Bậc I (IRON I -> DIAMOND I)
    if (isPromotion) {
      if (['UNRATED', 'UNRANKED', ''].includes(rawTier)) {
        const errMsg = `Tài khoản ${fullName} hiện chưa có Rank (Unranked) ở chế độ ${queueName}. Vui lòng chuyển sang gói Phân Hạng (5 Trận)!`;
        setAccountCheckError(errMsg);
        if (!isSilent) {
          toast.warning('Tài khoản chưa có Rank mùa này. Vui lòng chuyển sang gói Phân Hạng!');
        }
        return;
      }

      if (['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(rawTier)) {
        const errMsg = `Tài khoản ${fullName} hiện đang là ${tierVi} (${rawLp} LP). Gói Thăng Hạng chỉ áp dụng cho bậc Sắt I → Kim Cương I. Vui lòng chuyển sang gói Cày Điểm LP!`;
        setAccountCheckError(errMsg);
        if (!isSilent) {
          toast.error(`Tài khoản đã đạt ${tierVi}, vui lòng chuyển sang gói Cày Điểm LP!`);
        }
        return;
      }

      const matchedPromo = LOL_PROMOTION_SERIES.find((p) => p.fromTier === rawTier);
      if (!matchedPromo || rawRank !== 'I') {
        const errMsg = `Tài khoản ở chế độ ${queueName} hiện là ${cleanRankDisplay} (${rawLp} LP) — chưa đạt Bậc I. Gói Thăng Hạng chỉ áp dụng cho tài khoản đang ở Bậc I!`;
        setAccountCheckError(errMsg);
        if (!isSilent) {
          toast.warning(`Tài khoản đang ở ${cleanRankDisplay}, chưa đạt Bậc I để đặt gói Thăng Hạng!`);
        }
        return;
      }

      setAccountCheckError('');
      setSelectedPromoId(matchedPromo.id);
      if (!isSilent) {
        toast.success(
          `Đã nhận diện ${fullName} (${matchedPromo.fromLabel} - ${rawLp} LP). Đủ điều kiện cày Thăng Hạng lên ${matchedPromo.toLabel}!`
        );
      }
      return;
    }

    // 1. DỊCH VỤ RANK BOOST: Áp dụng cho Rank đã phân hạng & <= Cao Thủ (LMHT) hoặc < Radiant (Valorant)
    if (isRankBoost) {
      if (['UNRATED', 'UNRANKED', ''].includes(rawTier)) {
        const errMsg = `Tài khoản ${fullName} hiện chưa có Rank (${isValorant ? 'Unrated' : 'Chưa xếp hạng'}). Vui lòng chuyển sang gói Phân Hạng (5 Trận) hoặc kiểm tra lại đúng game / máy chủ!`;
        setAccountCheckError(errMsg);
        if (!isSilent) {
          toast.warning(`Tài khoản chưa có Rank mùa này (${isValorant ? 'Unrated' : 'Unranked'}). Vui lòng chuyển sang gói Phân Hạng!`);
        }
        return;
      }

      if (isValorant && rawTier === 'RADIANT') {
        const errMsg = 'Tài khoản đã đạt Radiant, vui lòng chuyển sang gói Cày Điểm RR';
        setAccountCheckError(`${errMsg} (Hiện tại: Radiant - ${rawLp} RR)`);
        if (!isSilent) toast.error(errMsg);
        return;
      }

      const isAboveMaster = !isValorant && ['GRANDMASTER', 'CHALLENGER'].includes(rawTier);
      if (isAboveMaster) {
        const errMsg = 'Vui lòng nhập ingame có mức Rank Cao Thủ trở xuống';
        setAccountCheckError(`${errMsg} (Tài khoản hiện đang là ${tierVi} ở chế độ ${queueName})`);
        if (!isSilent) toast.error(errMsg);
        return;
      }

      setAccountCheckError('');
      // Tự động cập nhật Bậc Rank hiện tại (hỗ trợ cả LMHT I-IV & Valorant 1-3, kể cả dạng gộp "PLATINUM 1")
      const foundStep = resolveRiotRankStep(rawTier, rawRank);
      if (foundStep) {
        setCurrentRankId(foundStep.id);
        const curIdx = activeRankSteps.findIndex((s) => s.id === foundStep.id);
        const desIdx = activeRankSteps.findIndex((s) => s.id === desiredRankId);
        if (desIdx <= curIdx) {
          const nextIdx = Math.min(curIdx + 1, activeRankSteps.length - 1);
          setDesiredRankId(activeRankSteps[nextIdx].id);
        }
      }

      if (!isSilent) {
        const unitLabel = isValorant ? 'RR' : 'LP';
        toast.success(`Đã nhận diện hàng chờ ${queueName}: ${fullName} (${cleanRankDisplay} - ${rawLp} ${unitLabel})!`);
      }
    }

    // 2. DỊCH VỤ CÀY ĐIỂM LP / RR (NET WINS): Cao Thủ+ (LMHT) & Immortal 1+ (Valorant)
    if (isPointBoost || serviceSlug === 'net-wins') {
      const isLolGame = (game.id || '').toLowerCase() === 'lol';

      if (isLolGame) {
        const isApex = ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(rawTier);
        if (isApex) {
          setAccountCheckError('');
          setCurrentPoints(rawLp);
          if (desiredPoints <= rawLp) {
            setDesiredPoints(rawLp + 100);
          }

          if (rawTier === 'MASTER') {
            setSelectedPointSegment('master');
          } else if (rawTier === 'GRANDMASTER') {
            setSelectedPointSegment('grandmaster');
          } else if (rawTier === 'CHALLENGER') {
            setSelectedPointSegment('challenger');
          }

          if (!isSilent) {
            toast.success(`Đã nhận diện hàng chờ ${queueName}: ${fullName} (${cleanRankDisplay} - ${rawLp} LP)!`);
          }
        } else {
          // Rank < Cao Thủ (Ví dụ Kim Cương I) ở LMHT
          setSelectedPointSegment('master');
          setCurrentPoints(0);
          setDesiredPoints(100);
          setAccountCheckError(
            `Tài khoản ở chế độ ${queueName} hiện là ${cleanRankDisplay} (${rawLp} LP). Dịch vụ Cày Điểm LP chỉ áp dụng cho bậc Cao Thủ trở lên. Vui lòng chuyển sang gói Cày Cấp Bậc Rank hoặc chọn chế độ khác!`
          );
        }
      } else if (isValorant) {
        const isValEligible = ['IMMORTAL', 'RADIANT'].includes(rawTier);
        if (isValEligible) {
          const resolved = resolveValorantPointBracket(rawLp, overrideMaxRR ?? valorantMaxRR);
          setAccountCheckError('');
          setSelectedPointSegment(resolved.segmentId);
          setCurrentPoints(rawLp);

          // Tự động thiết lập mục tiêu hợp lệ trong khoảng [minPoint, maxPoint] của phân khúc
          const defaultDesired =
            resolved.segmentId === 'immortal1_2'
              ? 100
              : resolved.segmentId === 'immortal2_3'
                ? 200
                : Math.min(resolved.maxPoint, Math.max(rawLp + 100, 300));
          setDesiredPoints(Math.min(resolved.maxPoint, Math.max(rawLp + 1, defaultDesired)));

          if (!isSilent) {
            toast.success(
              `Đã nhận diện ${fullName}: ${cleanRankDisplay} (${rawLp} RR). Đã tự động khóa khoảng ${resolved.minPoint} – ${resolved.maxPoint} RR!`
            );
          }
        } else {
          // Rank < Immortal 1 ở Valorant (VD: Diamond 1, Ascendant 3, Unrated)
          setSelectedPointSegment('immortal1_2');
          setCurrentPoints(0);
          setDesiredPoints(100);
          const errMsg = `Tài khoản hiện đang là ${cleanRankDisplay} (${rawLp} RR). Gói Cày Điểm RR Valorant chỉ áp dụng từ bậc Immortal 1 trở lên!`;
          setAccountCheckError(errMsg);
          if (!isSilent) {
            toast.error('Tài khoản phải đạt mức rank Immortal 1 trở lên để sử dụng gói Cày Điểm RR!');
          }
        }
      } else {
        setAccountCheckError('');
        setCurrentPoints(rawLp);
        if (desiredPoints <= rawLp) {
          setDesiredPoints(rawLp + 100);
        }
        if (!isSilent) {
          toast.success(`Đã nhận diện tài khoản: ${fullName} (${cleanRankDisplay}). Đã cập nhật Điểm hiện tại!`);
        }
      }
    }
  };

  // Tra cứu & Kiểm tra Rank & Điểm LP từ Riot Games API (Hỗ trợ gọi tự động hoặc nút bấm)
  const handleCheckAccountRank = async (targetOrEvent?: string | React.FormEvent, isSilent = false) => {
    if (targetOrEvent && typeof targetOrEvent !== 'string' && 'preventDefault' in targetOrEvent) {
      targetOrEvent.preventDefault();
    }
    const nameToCheck = (typeof targetOrEvent === 'string' ? targetOrEvent : accountCheckInput).trim();
    if (!nameToCheck) {
      if (!isSilent) toast.error('Vui lòng nhập tên in-game và tagline (Ví dụ: Mary Tái Lâm #2003)');
      return;
    }

    setIsCheckingAccount(true);
    setAccountCheckError('');

    const targetQueue = isValorant
      ? 'COMPETITIVE'
      : queueType === 'FLEX'
        ? 'RANKED_FLEX_SR'
        : 'RANKED_SOLO_5x5';

    try {
      const res = await fetch('/api/games/player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: (game.id || 'LOL').toUpperCase(),
          server: server || 'VN',
          name: nameToCheck,
          queueType: queueType || 'SOLO_DUO',
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        const errMsg = sanitizeLookupErrorMessage(
          data,
          'Không thể kiểm tra thông tin người chơi. Vui lòng thử lại!'
        );
        setAccountCheckError(errMsg);
        setCheckedAccount(null);
        if (!isSilent) toast.error(errMsg);
        return;
      }

      if (data.isMock && !isSilent) {
        const mockMsg = sanitizeLookupErrorMessage(
          { mockReason: data.mockReason },
          'Dữ liệu thử nghiệm'
        );
        toast.warning(`Chế độ giả lập (Mock): ${mockMsg}`);
      }

      const matchedLeague =
        Array.isArray(data.leagues)
          ? data.leagues.find((l: any) => l.queueType === targetQueue) || null
          : null;

      const rawTierParts = String(matchedLeague?.tier || 'UNRANKED').trim().split(/[\s_]+/).filter(Boolean);
      const rawTier = (rawTierParts[0] || 'UNRANKED').toUpperCase();
      const rawRank = String(matchedLeague?.rank || rawTierParts[1] || '').trim().toUpperCase();
      const rawLp = Number(matchedLeague?.leaguePoints ?? 0);
      const wins = Number(matchedLeague?.wins ?? 0);
      const losses = Number(matchedLeague?.losses ?? 0);
      const tierVi = isValorant
        ? rawTier === 'RADIANT'
          ? 'Radiant'
          : rawTier === 'UNRANKED' || rawTier === 'UNRATED'
            ? 'Unrated'
            : rawTier.charAt(0) + rawTier.slice(1).toLowerCase()
        : formatRankDisplayVi(rawTier);
      const isApex = ['MASTER', 'GRANDMASTER', 'CHALLENGER', 'RADIANT'].includes(rawTier);
      const cleanRankDisplay = isApex ? tierVi : `${tierVi}${rawRank ? ' ' + rawRank : ''}`;
      const fullName = data.gameName ? `${data.gameName}#${data.tagLine}` : nameToCheck;
      const currentQueueTitle = isValorant
        ? 'Competitive'
        : queueType === 'FLEX'
          ? 'Linh Hoạt'
          : 'Đơn / Đôi';

      const effectiveMaxRR =
        isValorant && Number(data.leaderboardTop1RR) >= 550
          ? Number(data.leaderboardTop1RR)
          : valorantMaxRR;

      if (isValorant && typeof data.region === 'string' && data.region.trim()) {
        setServer(data.region.trim().toUpperCase());
      }

      // Tự động chuyển sang máy chủ LMHT thực tế nếu hệ thống dò thấy tài khoản thuộc cụm server khác
      if (!isValorant && typeof data.detectedServer === 'string' && data.detectedServer.trim()) {
        const nextServer = data.detectedServer.trim().toUpperCase();
        if (nextServer !== server.toUpperCase()) {
          setServer(nextServer);
          if (!isSilent && data.serverAutoDetected) {
            toast.info(`Đã tự động chuyển sang máy chủ ${nextServer} khớp với tài khoản Riot của bạn!`);
          }
        }
      }

      if (isValorant && Number(data.leaderboardTop1RR) >= 550) {
        setValorantMaxRR(effectiveMaxRR);
        setValorantLeaderboardMeta((prev) => ({
          ...prev,
          source: data.leaderboardSource === 'live' ? 'live' : prev.source,
        }));
      }

      const resolvedGainAnalysis = resolveLeagueGainAnalysis(matchedLeague, data.gainAnalysis);

      const resolvedAccountLevel =
        typeof data.accountLevel === 'number' && Number.isFinite(data.accountLevel)
          ? data.accountLevel
          : null;
      const resolvedMinLevel = Number(data.minRankedLevel) || (isValorant ? 20 : 30);

      // Lưu thông tin tài khoản Riot đã xác thực (kèm kết quả phân tích Elo / Gain & Level tài khoản)
      setCheckedAccount({
        gameName: data.gameName || fullName,
        tagLine: data.tagLine || '',
        riotId: fullName,
        tier: rawTier,
        tierVi,
        rank: isApex ? '' : rawRank,
        lp: rawLp,
        wins,
        losses,
        queueName: currentQueueTitle,
        isMock: data.isMock,
        allLeagues: data.leagues || [],
        gainAnalysis: resolvedGainAnalysis,
        lastSeasonRank: data.lastSeasonRank || null,
        accountLevel: resolvedAccountLevel,
        minRankedLevel: resolvedMinLevel,
      });

      // Tự động áp dụng mức LP/RR Gain đã xác thực từ Riot API
      setLpGain(resolvedGainAnalysis.recommendedGainId);
      if (isLolKeoRank && rawTier && rawTier !== 'UNRANKED') {
        const normalizedFrom = normalizeLolTierId(rawTier);
        setKeoRankFromTier(normalizedFrom);
      }

      // Áp dụng rank/điểm vào dịch vụ
      applyAccountRankToService(
        {
          tier: rawTier,
          tierVi,
          rank: isApex ? '' : rawRank,
          lp: rawLp,
          cleanRankDisplay,
          fullName,
          queueName: currentQueueTitle,
          overrideMaxRR: effectiveMaxRR,
          accountLevel: resolvedAccountLevel,
          minRankedLevel: resolvedMinLevel,
          lastSeasonRank: data.lastSeasonRank || null,
        },
        isSilent
      );
    } catch (err: any) {
      const msg = err.message || 'Lỗi khi kiểm tra thông tin tài khoản';
      setAccountCheckError(msg);
      setCheckedAccount(null);
      if (!isSilent) toast.error(msg);
    } finally {
      setIsCheckingAccount(false);
    }
  };

  // Tự động chuyển đổi và nhận diện lại Rank khi người dùng đổi hàng chờ (Đơn/Đôi <-> Linh Hoạt)
  useEffect(() => {
    if (!isRiotGame || !checkedAccount) return;

    const targetQueue = isValorant
      ? 'COMPETITIVE'
      : queueType === 'FLEX'
        ? 'RANKED_FLEX_SR'
        : 'RANKED_SOLO_5x5';

    const currentQueueTitle = isValorant
      ? 'Competitive'
      : queueType === 'FLEX'
        ? 'Linh Hoạt'
        : 'Đơn / Đôi';

    if (Array.isArray(checkedAccount.allLeagues) && checkedAccount.allLeagues.length > 0) {
      const matchedLeague = checkedAccount.allLeagues.find((l: any) => l.queueType === targetQueue) || null;
      const rawTierParts = String(matchedLeague?.tier || 'UNRANKED').trim().split(/[\s_]+/).filter(Boolean);
      const rawTier = (rawTierParts[0] || 'UNRANKED').toUpperCase();
      const rawRank = String(matchedLeague?.rank || rawTierParts[1] || '').trim().toUpperCase();
      const rawLp = Number(matchedLeague?.leaguePoints ?? 0);
      const wins = Number(matchedLeague?.wins ?? 0);
      const losses = Number(matchedLeague?.losses ?? 0);
      const tierVi = formatRankDisplayVi(rawTier);
      const isApex = ['MASTER', 'GRANDMASTER', 'CHALLENGER', 'RADIANT'].includes(rawTier);
      const cleanRankDisplay = isApex ? tierVi : `${tierVi}${rawRank ? ' ' + rawRank : ''}`;

      const switchedGainAnalysis = resolveLeagueGainAnalysis(matchedLeague, null);

      setCheckedAccount((prev) =>
        prev
          ? {
            ...prev,
            tier: rawTier,
            tierVi,
            rank: isApex ? '' : rawRank,
            lp: rawLp,
            wins,
            losses,
            queueName: currentQueueTitle,
            gainAnalysis: switchedGainAnalysis,
          }
          : null
      );
      setLpGain(switchedGainAnalysis.recommendedGainId);

      applyAccountRankToService(
        {
          tier: rawTier,
          tierVi,
          rank: isApex ? '' : rawRank,
          lp: rawLp,
          cleanRankDisplay,
          fullName: checkedAccount.riotId,
          queueName: currentQueueTitle,
        },
        true
      );
    } else if (accountCheckInput.trim()) {
      handleCheckAccountRank(accountCheckInput.trim(), true);
    }
  }, [queueType]);

  // Tự động kiểm tra thông tin tài khoản Riot khi người dùng gõ (Debounce 600ms) - Tiện lợi tối đa
  useEffect(() => {
    if (!isRiotGame || !(isRankBoost || isPointBoost || isPlacements || serviceSlug === 'net-wins')) return;

    const trimmed = accountCheckInput.trim();
    // Điều kiện auto-check: có dấu # và có cả tên lẫn tag
    if (!trimmed.includes('#')) {
      if (checkedAccount) {
        setCheckedAccount(null);
        setLpGain('20_24');
      }
      return;
    }

    const parts = trimmed.split('#');
    if (!parts[0]?.trim() || !parts[1]?.trim()) {
      return;
    }

    const currentQueueTitle = isValorant
      ? 'Competitive'
      : queueType === 'FLEX'
        ? 'Linh Hoạt'
        : 'Đơn / Đôi';
    // Nếu đã xác thực đúng Riot ID này và cùng hàng chờ thì không check lại
    if (
      checkedAccount &&
      checkedAccount.riotId.toLowerCase() === trimmed.toLowerCase() &&
      checkedAccount.queueName === currentQueueTitle
    ) {
      return;
    }

    const timer = setTimeout(() => {
      handleCheckAccountRank(trimmed, true);
    }, 600);

    return () => clearTimeout(timer);
  }, [accountCheckInput, server, isRiotGame, isRankBoost, isPointBoost, serviceSlug]);

  // Xử lý áp dụng mã giảm giá
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setAppliedCoupon(null);
      return;
    }
    const cleanCode = couponCode.trim().toUpperCase();
    setIsApplyingCoupon(true);

    try {
      // 1. Nếu là mã Voucher đổi từ Tích Điểm Loyalty (bắt đầu bằng LRV-)
      if (cleanCode.startsWith('LRV-')) {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        if (!token) {
          toast.error('Vui lòng đăng nhập để áp dụng voucher tích điểm của bạn');
          return;
        }

        const res = await fetch('/api/loyalty/vouchers/validate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            code: cleanCode,
            orderAmount: calculation.totalPrice,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || data.error || 'Voucher không hợp lệ hoặc đã hết hạn');
        }

        setAppliedCoupon(data.voucher);
        toast.success(`Đã áp dụng voucher ${data.voucher.title || cleanCode} thành công!`);
        return;
      }

      // 2. Nếu là coupon riêng của Booster được chỉ định
      const boosterCoupon = assignedBooster?.boosterData?.service_settings?.coupon;
      if (boosterCoupon && boosterCoupon.isActive && boosterCoupon.code.toUpperCase() === cleanCode) {
        setAppliedCoupon({ ...boosterCoupon, isBooster: true });
        toast.success(`Đã áp dụng mã giảm giá ${boosterCoupon.discountPercent}% của Booster!`);
        return;
      }

      // 3. Kiểm tra qua API coupon hệ thống
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleanCode,
          orderValue: calculation.totalPrice,
          boosterId: assignedBooster?.user?._id || assignedBooster?._id,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Mã khuyến mãi không hợp lệ hoặc đã hết hạn');
      }

      setAppliedCoupon(data.coupon);
      toast.success('Áp dụng mã giảm giá thành công!');
    } catch (err: any) {
      toast.error(err.message || 'Mã khuyến mãi không hợp lệ hoặc đã hết hạn');
      setAppliedCoupon(null);
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  // Đẩy sự kiện view_service lên GTM dataLayer (không chứa dữ liệu nhạy cảm)
  useEffect(() => {
    if (!game?.id || !serviceSlug) return;
    trackSeoEvent('view_service', {
      game_id: game.id,
      service_slug: serviceSlug,
    });
  }, [game?.id, serviceSlug]);

  // Xử lý Đặt hàng & Escrow Hold
  const handlePlaceOrder = async () => {
    trackSeoEvent('begin_checkout', {
      game_id: game.id,
      service_slug: serviceSlug,
      value: finalPrice,
    });
    const userStr = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

    if (!userStr || !token) {
      toast.error('Vui lòng đăng nhập để tiến hành đặt dịch vụ');
      router.push('/login?redirect=' + encodeURIComponent(window.location.pathname + window.location.search));
      return;
    }

    try {
      const parsedUser = JSON.parse(userStr);
      if (parsedUser?.role === 'BOOSTER') {
        toast.error('Tài khoản Booster không thể đặt đơn dịch vụ cày thuê (kể cả tự đặt hoặc thuê Booster khác). Vui lòng dùng tài khoản Khách hàng!');
        return;
      }
    } catch {}

    // BẮT BUỘC: Kiểm tra & xác thực thông tin tài khoản Riot trước khi đặt hàng
    if (isRiotGame && (isRankBoost || isPointBoost || isPlacements || isPromotion || isLeveling || serviceSlug === 'net-wins')) {
      if (!checkedAccount) {
        toast.error('Vui lòng kiểm tra và xác thực thông tin tài khoản Riot (Ingame # Tagline) trước khi đặt hàng!');
        const checkEl = document.getElementById('riot-account-check-box');
        if (checkEl) {
          checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      // Gói Cày Cấp Độ (Leveling): chỉ áp dụng cho tài khoản < Level 30 (LMHT) / < Level 20 (Valorant)
      if (isLeveling) {
        if (
          typeof checkedAccount.accountLevel === 'number' &&
          checkedAccount.accountLevel >= levelingMaxCap
        ) {
          toast.error(
            `Tài khoản ${checkedAccount.riotId} hiện đã đạt Level ${checkedAccount.accountLevel} (≥ Level ${levelingMaxCap}) — đã mở khóa Đấu Xếp Hạng. Vui lòng chuyển sang gói Phân Hạng hoặc Cày Rank!`
          );
          const checkEl = document.getElementById('riot-account-check-box');
          if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      } else {
        // Chặn mọi gói Ranked (Cày Rank, Cày Điểm, Phân Hạng, Thăng Hạng) nếu tài khoản chưa đạt Level 20 (Valorant) / Level 30 (LMHT)
        if (isCheckedAccountUnderLevel) {
          toast.error(
            `Tài khoản ${checkedAccount.riotId} hiện đang ở Level ${checkedAccount.accountLevel} (yêu cầu tối thiểu Level ${minRequiredRankedLevel} để mở khóa Đấu Xếp Hạng). Vui lòng chuyển sang gói Cày Cấp ${minRequiredRankedLevel}!`
          );
          const checkEl = document.getElementById('riot-account-check-box');
          if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }

      // Gói Phân Hạng: chỉ áp dụng khi tài khoản chưa có Rank mùa này
      if (isPlacements && !isCheckedAccountUnranked) {
        toast.error(
          `Tài khoản ${checkedAccount.riotId} đã hoàn thành Phân Hạng mùa này (${checkedAccount.tierVi}${checkedAccount.rank ? ' ' + checkedAccount.rank : ''}). Vui lòng chuyển sang gói Cày Cấp Bậc Rank!`
        );
        const checkEl = document.getElementById('riot-account-check-box');
        if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      // Chặn đặt đơn Cày Rank / Cày Điểm / Thăng Hạng nếu tài khoản đang Unrated / Unranked (chưa đánh phân hạng mùa này)
      if (!isPlacements && !isLeveling && isCheckedAccountUnranked) {
        toast.error(
          `Tài khoản ${checkedAccount.riotId} hiện chưa có Rank (${isValorant ? 'Unrated' : 'Unranked'}). Vui lòng chuyển sang gói Phân Hạng (5 Trận) hoặc kiểm tra lại đúng game / máy chủ!`
        );
        const checkEl = document.getElementById('riot-account-check-box');
        if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      // Gói Thăng Hạng (Promotion - LMHT): bắt buộc tài khoản đang ở Bậc I (IRON I -> DIAMOND I)
      if (isPromotion && (game.id || '').toLowerCase() === 'lol') {
        const matchedPromo = LOL_PROMOTION_SERIES.find((p) => p.fromTier === checkedAccount.tier);
        if (!matchedPromo || checkedAccount.rank !== 'I') {
          toast.error(
            `Tài khoản ở chế độ ${checkedAccount.queueName} hiện là ${checkedAccount.tierVi}${checkedAccount.rank ? ' ' + checkedAccount.rank : ''} (${checkedAccount.lp} LP). Gói Thăng Hạng chỉ áp dụng cho tài khoản đang ở Bậc I (Sắt I → Kim Cương I)!`
          );
          const checkEl = document.getElementById('riot-account-check-box');
          if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }

      // Chặn đặt đơn Cày Điểm LP nếu tài khoản trong LMHT chưa đạt bậc Cao Thủ
      if (isPointBoost && (game.id || '').toLowerCase() === 'lol') {
        if (!['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier)) {
          toast.error(
            `Tài khoản ở chế độ ${checkedAccount.queueName} hiện là ${checkedAccount.tierVi} ${checkedAccount.rank}. Dịch vụ Cày Điểm LP chỉ áp dụng cho bậc Cao Thủ trở lên. Vui lòng chuyển sang gói Cày Cấp Bậc Rank!`
          );
          const checkEl = document.getElementById('riot-account-check-box');
          if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }

      // Chặn đặt đơn Cày Điểm RR nếu tài khoản Valorant chưa đạt Immortal 1 trở lên
      if (isPointBoost && isValorant) {
        if (!['IMMORTAL', 'RADIANT'].includes(checkedAccount.tier)) {
          toast.error(
            `Tài khoản Valorant hiện đang là ${checkedAccount.tierVi}${checkedAccount.rank ? ' ' + checkedAccount.rank : ''} (${checkedAccount.lp} RR). Gói Cày Điểm RR chỉ áp dụng từ bậc Immortal 1 trở lên. Vui lòng chuyển sang gói Cày Cấp Bậc Rank!`
          );
          const checkEl = document.getElementById('riot-account-check-box');
          if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }

      // Chặn đặt đơn Cày Rank nếu tài khoản > Cao Thủ (LMHT) hoặc đã đạt Radiant (Valorant)
      if (isRankBoost && (game.id || '').toLowerCase() === 'lol') {
        if (['GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier)) {
          toast.error('Vui lòng chọn tài khoản có mức rank Cao Thủ trở xuống để cày rank!');
          const checkEl = document.getElementById('riot-account-check-box');
          if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }
      if (isRankBoost && isValorant && checkedAccount.tier === 'RADIANT') {
        toast.error('Tài khoản đã đạt Radiant! Vui lòng chuyển sang gói Cày Điểm RR để leo thêm điểm.');
        const checkEl = document.getElementById('riot-account-check-box');
        if (checkEl) checkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }

    if (!isAovTopTuong && calculation.totalPrice <= 0) {
      toast.error(
        isMatches
          ? 'Vui lòng chọn số lượng trận cần cày hợp lệ'
          : isPlacements
            ? 'Vui lòng chọn số lượng trận phân hạng từ 1 đến 5'
            : isPointBoost
              ? 'Vui lòng chọn số điểm cần cày hợp lệ'
              : 'Vui lòng chọn rank mong muốn cao hơn rank hiện tại'
      );
      return;
    }

    if (isPointBoost) {
      if (currentPoints < 0 || desiredPoints < 0) {
        toast.error('Điểm hiện tại và điểm mong muốn không được nhỏ hơn 0');
        return;
      }
      if (currentPoints >= desiredPoints) {
        toast.error('Điểm mong muốn phải lớn hơn điểm hiện tại (Điểm hiện tại không được lớn hơn điểm mong muốn)');
        return;
      }
      if (isValorant && valorantActiveRange) {
        if (currentPoints < valorantActiveRange.min || desiredPoints > valorantActiveRange.max) {
          toast.error(
            `Phân khúc ${selectedPointTierObj.label} chỉ cho phép khoảng điểm từ ${valorantActiveRange.min.toLocaleString('vi-VN')} đến ${valorantActiveRange.max.toLocaleString('vi-VN')} RR!`
          );
          return;
        }
      }
    }

    if (isLeveling) {
      if (currentLevel < 1 || desiredLevel <= currentLevel || desiredLevel > levelingMaxCap) {
        toast.error(`Vui lòng chọn lộ trình cấp độ hợp lệ (từ Level 1 đến Level ${levelingMaxCap})`);
        return;
      }
    }

    if (isMatches) {
      if (matchCount < 1 || matchCount > 10) {
        toast.error('Số lượng trận đấu phải từ 1 đến 10 trận');
        return;
      }
    }

    if (isPlacements) {
      if (placementMatches < 1 || placementMatches > 5) {
        toast.error('Số lượng trận phân hạng phải từ 1 đến 5 trận');
        return;
      }
    }

    if (isCoaching) {
      if (!coachingDate || !coachingTime) {
        toast.error('Vui lòng chọn Ngày và Giờ bắt đầu buổi Coaching dự kiến!');
        const schEl = document.getElementById('coaching-schedule-box');
        if (schEl) schEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const scheduledIso = new Date(`${coachingDate}T${coachingTime}:00+07:00`);
      if (Number.isNaN(scheduledIso.getTime()) || scheduledIso.getTime() < Date.now() + 10 * 60 * 1000) {
        toast.error('Thời gian bắt đầu buổi Coaching phải sau thời điểm hiện tại ít nhất 10 phút!');
        const schEl = document.getElementById('coaching-schedule-box');
        if (schEl) schEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (coachingScheduleConflict) {
        toast.error(coachingScheduleConflict);
        const schEl = document.getElementById('coaching-schedule-box');
        if (schEl) schEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (!discordId.trim()) {
        toast.error('Vui lòng nhập Discord ID để Coach liên hệ gọi Voice & chia sẻ màn hình!');
        const contactEl = document.getElementById('coaching-contact-box');
        if (contactEl) contactEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (coachingHours < 1 || coachingHours > 20) {
        toast.error('Thời lượng Coaching phải từ 1 đến 20 đơn vị');
        return;
      }
    }

    if (isAovTopTuong) {
      if (!topCurrentPower || Number(topCurrentPower) <= 0) {
        toast.error('Vui lòng nhập điểm lực chiến hiện tại của tướng!');
        return;
      }
      if ((addons.selectedChampions || []).length === 0) {
        toast.error('Vui lòng chọn tướng cần cày Top!');
        setIsChampionModalOpen(true);
        return;
      }
      if (!topTargetBadge) {
        toast.error('Vui lòng chọn Cục Top mong muốn!');
        return;
      }
      if (!topProofImage) {
        toast.error('Vui lòng tải ảnh chụp màn hình Tướng trong game (hiển thị Rank & Chiến lực) để Booster xác minh!');
        return;
      }
    }

    if (isCustomService && activeCustomConfig.requireChampionSelect) {
      if ((addons.selectedChampions || []).length === 0) {
        toast.error('Vui lòng chọn ít nhất 1 tướng cần cày cho dịch vụ này!');
        setIsChampionModalOpen(true);
        return;
      }
    }

    if (isLolKeoRank) {
      if (keoRankMode === 'BY_RANK') {
        const tierCheck = calculateKeoRankTierPrice(
          keoRankFromTier,
          keoRankToTier,
          activeCustomConfig.tierTransitionPrices,
        );
        if (!tierCheck.valid || tierCheck.totalPrice <= 0) {
          toast.error('Rank mong muốn phải cao hơn Rank hiện tại!');
          return;
        }
      }
      if (!keoRankPolicyAccepted) {
        toast.error('Vui lòng xác nhận đồng ý Quy định & Cam kết Kéo Rank trước khi đặt đơn!');
        return;
      }
    }

    if (isDuoIngameCustom) {
      const resolvedIngame = (ingameAccount || checkedAccount?.riotId || '').trim();
      if (!resolvedIngame) {
        toast.error('Vui lòng nhập Tên Ingame (hoặc kiểm tra Riot ID) để Booster mời bạn vào trận!');
        return;
      }
    } else if (!isCoaching && (!ingameAccount.trim() || !ingamePassword.trim())) {
      toast.error('Vui lòng điền đầy đủ tài khoản và mật khẩu in-game');
      return;
    }

    if (addons.specificRole) {
      const selected = addons.selectedRoles || [];
      if (selected.length === 0) {
        toast.error(
          isValorant
            ? 'Vui lòng chọn ít nhất 1 vai trò Đặc vụ (Duelist, Initiator, Controller, Sentinel)!'
            : 'Vui lòng chọn ít nhất 1 vị trí đường hoặc chọn Đường Bất Kỳ'
        );
        return;
      }
    }

    if (addons.specificChamps) {
      const selected = addons.selectedChampions || [];
      if (selected.length === 0) {
        toast.error(
          isValorant
            ? 'Vui lòng chọn ít nhất 1 Đặc vụ ưu tiên hoặc tắt tùy chọn Đặc vụ!'
            : 'Vui lòng chọn ít nhất 1 tướng ưu tiên hoặc tắt tùy chọn tướng!'
        );
        setIsChampionModalOpen(true);
        return;
      }
    }

    if (addons.flash && addons.schedule) {
      toast.error('Không thể chọn đồng thời "Cày siêu tốc" (cày liên tục) và "Đặt lịch cày". Vui lòng chỉ chọn 1 trong 2!');
      return;
    }

    if (addons.schedule) {
      if (!addons.scheduleDetails?.startDate) {
        toast.error('Vui lòng chọn ngày bắt đầu cày mong muốn');
        return;
      }
      const todayStr = getLocalDateString();
      if (addons.scheduleDetails.startDate < todayStr) {
        toast.error('Ngày bắt đầu cày không thể ở quá khứ. Vui lòng chọn từ hôm nay trở đi.');
        return;
      }

      if (assignedBooster) {
        const scheduleVal = validateScheduleWithBooster(addons.scheduleDetails, assignedBooster);
        if (scheduleVal.hasConflict) {
          toast.error(
            `Xung đột lịch với Booster: ${scheduleVal.message || 'Lịch đã chọn nằm ngoài thời gian làm việc của Booster.'} Vui lòng căn chỉnh lại hoặc đổi Booster!`,
            { duration: 6000 }
          );
          return;
        }
      }
    }

    try {
      setIsSubmitting(true);

      const aovStartRankInfo = isAov && isPointBoost && isSelectedAovHighStar ? getAovHighRankByStars(currentPoints) : null;
      const aovTargetRankInfo = isAov && isPointBoost && isSelectedAovHighStar ? getAovHighRankByStars(desiredPoints) : null;
      const resolvedOrderServiceType = serviceSlug.toUpperCase().replace(/-/g, '_');

      const resolvedRoles = addons.specificRole ? (addons.selectedRoles || []) : [];
      const resolvedChamps = addons.specificChamps ? (addons.selectedChampions || []) : [];
      const resolvedSchedule = addons.schedule ? addons.scheduleDetails : undefined;
      const resolvedAddons = {
        ...addons,
        schedule: Boolean(addons.schedule),
        scheduleDetails: resolvedSchedule,
        roles: resolvedRoles,
        selectedRoles: resolvedRoles,
        champions: resolvedChamps,
        selectedChampions: resolvedChamps,
      };

      const orderPayload = {
        game: game.id.toUpperCase(),
        serviceType: resolvedOrderServiceType,
        boosterId: assignedBooster?.user?._id || null,
        is_auto_matched: !isManualSelectBooster && Boolean(assignedBooster),
        options: {
          ...resolvedAddons,
          roles: resolvedRoles,
          selectedRoles: resolvedRoles,
          rolesDisplay: resolvedRoles.map((r) => getLaneMeta(r, game.id).name),
          champions: resolvedChamps,
          selectedChampions: resolvedChamps,
        },
        pricing: isAovTopTuong
          ? {
              pricing_mode: 'QUOTE',
              original_price: 0,
              listed_price: 0,
              base_price: 0,
              addons_cost: 0,
              service_fee: 0,
              platform_fee_percent: platformFeePercent,
              discount_amount: 0,
              final_price: 0,
              total_amount: 0,
              deposit_amount: 0,
              deposit_percent: 100,
              coupon_code: null,
            }
          : {
              original_price: calculation.totalPrice,
              listed_price: calculation.totalPrice,
              base_price: calculation.basePrice,
              addons_cost: calculation.addonsCost,
              service_fee: serviceFee,
              platform_fee_percent: platformFeePercent,
              discount_amount: discountAmount,
              funding_source: appliedCoupon?.code?.toUpperCase().startsWith('LRV-')
                ? 'PLATFORM'
                : appliedCoupon?.isBooster
                  ? 'BOOSTER'
                  : appliedCoupon
                    ? 'PLATFORM'
                    : null,
              platform_subsidy: appliedCoupon?.code?.toUpperCase().startsWith('LRV-') ? discountAmount : 0,
              booster_discount: !appliedCoupon?.code?.toUpperCase().startsWith('LRV-') && appliedCoupon?.isBooster ? discountAmount : 0,
              final_price: finalPrice,
              total_amount: finalPrice,
              deposit_amount: finalDeposit,
              deposit_percent: effectiveDepositPercent,
              coupon_code: appliedCoupon ? appliedCoupon.code : null,
        },
        service_data: isCoaching
          ? {
            is_coaching: true,
            service_name: 'Huấn Luyện Coaching 1-1',
            coaching_type: coachingType,
            coaching_type_label:
              COACHING_MODES.find((m) => m.id === coachingType)?.label || 'Kèm Trực Tiếp (Live)',
            hours: coachingHours,
            unit: matchingBoosterService?.unitName || 'Giờ',
            unit_price: unitPrice,
            steps_count: coachingHours,
            discord_id: discordId.trim(),
            riot_id: coachingRiotId.trim() || null,
            ingame_name: coachingRiotId.trim() || null,
            vod_link: coachingVodLink.trim() || null,
            coaching_goals: coachingGoals,
            scheduled_start_at: new Date(`${coachingDate}T${coachingTime}:00+07:00`).toISOString(),
            schedule_status: 'PENDING_CONFIRM',
            reschedule_count: 0,
            server,
            note: orderNote.trim() || null,
          }
          : isPromotion
          ? {
            is_promotion: true,
            promo_from: selectedPromo.fromLabel,
            promo_to: selectedPromo.toLabel,
            current_rank: selectedPromo.fromLabel,
            desired_rank: selectedPromo.toLabel,
            tier: selectedPromo.fromTier,
            target_tier: selectedPromo.toTier,
            division: selectedPromo.fromDivision,
            target_division: selectedPromo.toDivision,
            queue_type: queueType,
            server,
            addons: resolvedAddons,
            roles: resolvedRoles,
            selectedRoles: resolvedRoles,
            steps_count: 1,
            ingame_name: checkedAccount?.riotId || null,
            current_lp: checkedAccount ? Number(checkedAccount.lp ?? 0) : 0,
            start_lp: checkedAccount ? Number(checkedAccount.lp ?? 0) : 0,
          }
          : isLeveling
            ? {
              is_leveling: true,
              service_name: isValorant ? 'Cày Cấp 20 Mở Khóa Rank' : 'Cày Cấp Độ 1-30',
              current_level: currentLevel,
              desired_level: desiredLevel,
              target_level: desiredLevel,
              levels_count: Math.max(1, desiredLevel - currentLevel),
              steps_count: Math.max(1, desiredLevel - currentLevel),
              unit_price: unitPrice,
              server,
              addons: resolvedAddons,
              roles: resolvedRoles,
              selectedRoles: resolvedRoles,
              ingame_name: checkedAccount?.riotId || null,
            }
          : isCustomService
            ? {
              is_custom_service: true,
              pricingModel:
                isLolKeoRank && keoRankMode === 'BY_RANK'
                  ? 'BY_RANK_TIER'
                  : effectiveCustomPricingType === 'FIXED'
                    ? 'FIXED_TRANSITION'
                    : 'UNIT_BASED',
              service_name: resolvedCustomServiceDef?.name || serviceDef.name,
              service_slug: serviceSlug,
              play_mode: activeCustomConfig.playMode,
              ...(isLolKeoRank && keoRankMode === 'BY_RANK'
                ? (() => {
                    const tierRes = calculateKeoRankTierPrice(
                      keoRankFromTier,
                      keoRankToTier,
                      activeCustomConfig.tierTransitionPrices,
                    );
                    return {
                      current_rank: tierRes.fromTier.label,
                      current_rank_id: tierRes.fromTier.id,
                      desired_rank: tierRes.toTier.label,
                      desired_rank_id: tierRes.toTier.id,
                      tier_steps_breakdown: tierRes.steps,
                      policy_accepted: true,
                    };
                  })()
                : isLolKeoRank
                  ? { policy_accepted: true }
                  : {}),
              unit:
                effectiveCustomPricingType === 'FIXED'
                  ? 'Gói'
                  : customUnitMode === 'HOUR'
                    ? 'Giờ'
                    : 'Trận',
              unit_name:
                effectiveCustomPricingType === 'FIXED'
                  ? 'Gói'
                  : customUnitMode === 'HOUR'
                    ? 'Giờ'
                    : 'Trận',
              unit_mode: customUnitMode,
              quantity: effectiveCustomPricingType === 'FIXED' ? 1 : customQuantity,
              steps_count: effectiveCustomPricingType === 'FIXED' ? 1 : customQuantity,
              unit_price: unitPrice,
              unitPrice: unitPrice,
              queue_type: queueType,
              server,
              discord_id: customDiscordId.trim() || null,
              ingame_name: (ingameAccount.trim() || checkedAccount?.riotId || '').trim() || null,
              selectedChampions: addons.selectedChampions || [],
              champions: addons.selectedChampions || [],
              ...(isAovTopTuong
                ? (() => {
                    const champName = (addons.selectedChampions || [])[0] || '';
                    const champObj = championsList.find(
                      (c: any) =>
                        c.name?.toLowerCase() === champName.toLowerCase() ||
                        c.id?.toLowerCase() === champName.toLowerCase(),
                    );
                    const badgeObj = getAovTopBadgeById(topTargetBadge);
                    return {
                      pricing_mode: 'QUOTE',
                      current_rank: topCurrentRank,
                      current_power: Number(topCurrentPower || 0),
                      selected_champion: {
                        id: champObj?.id || champName,
                        name: champObj?.name || champName,
                        imageUrl: champObj?.imageUrl || champObj?.image || '',
                      },
                      target_badge: topTargetBadge,
                      target_badge_label: badgeObj?.label || topTargetBadge,
                      target_badge_image: badgeObj?.image || '',
                      proof_image: topProofImage,
                    };
                  })()
                : {}),
              addons: resolvedAddons,
              roles: resolvedRoles,
              selectedRoles: resolvedRoles,
            }
          : isMatches
            ? {
              is_matches: true,
              service_name: 'Cày Theo Số Trận Thắng',
              match_count: matchCount,
              matches: matchCount,
              queue_type: queueType,
              server,
              addons: resolvedAddons,
              roles: resolvedRoles,
              selectedRoles: resolvedRoles,
              unit_price: unitPrice,
              steps_count: matchCount,
              ingame_name: checkedAccount?.riotId || null,
            }
          : isPlacements
            ? {
              is_placements: true,
              service_name: isValorant ? 'Phân Hạng Valorant (5 Trận)' : 'Phân Hạng Đầu Mùa',
              previous_season_rank: previousSeasonRank,
              previous_rank_label:
                getPlacementTiers(game.id).find((t) => t.id === previousSeasonRank)?.name ||
                TIER_CONFIG[previousSeasonRank]?.name ||
                previousSeasonRank,
              placement_matches: placementMatches,
              matches: placementMatches,
              steps_count: placementMatches,
              queue_type: queueType,
              server,
              addons: resolvedAddons,
              roles: resolvedRoles,
              selectedRoles: resolvedRoles,
              unit_price: placementEffectivePricePerMatch,
              ingame_name: checkedAccount?.riotId || null,
            }
          : isPointBoost
            ? {
              is_point_boost: true,
              pricingModel: 'UNIT_BASED',
              calc_mode: isAov ? 'BY_STAR' : isValorant ? 'BY_RR' : 'BY_LP',
              game: game.id.toUpperCase(),
              segment: selectedPointSegment,
              segment_label: selectedPointTierObj.label,
              current_rank: isAov && !isSelectedAovHighStar
                ? `${aovOddStartStep.label} (${aovOddCurrentStarsInDiv} sao)`
                : aovStartRankInfo ? aovStartRankInfo.label : selectedPointTierObj.label,
              desired_rank: isAov && !isSelectedAovHighStar
                ? aovOddTargetRank?.targetStepLabel || `${selectedPointTierObj.label} (+${aovOddStarsToAdd} sao)`
                : aovTargetRankInfo
                  ? aovTargetRankInfo.label
                  : `${selectedPointTierObj.label} (${desiredPoints} ${pointUnit})`,
              start_lp: isAov && !isSelectedAovHighStar ? aovOddCurrentStarsInDiv : currentPoints,
              target_lp: isAov && !isSelectedAovHighStar ? aovOddCurrentStarsInDiv + aovOddStarsToAdd : desiredPoints,
              current_lp: isAov && !isSelectedAovHighStar ? aovOddCurrentStarsInDiv : currentPoints,
              current_points: isAov && !isSelectedAovHighStar ? aovOddCurrentStarsInDiv : currentPoints,
              desired_points: isAov && !isSelectedAovHighStar ? aovOddCurrentStarsInDiv + aovOddStarsToAdd : desiredPoints,
              gained_points: gainedPoints,
              target_points: gainedPoints,
              num_games: gainedPoints,
              unit_price_per_lp: isAov && aovStarCalc ? aovStarCalc.effectiveUnitPrice : segmentRate,
              unitPrice: isAov && aovStarCalc ? aovStarCalc.effectiveUnitPrice : segmentRate,
              unit: pointUnit,
              rate: isAov && aovStarCalc ? aovStarCalc.effectiveUnitPrice : segmentRate,
              allowOverTarget: !isAov,
              chargeOverTarget: !isAov,
              maxOverTargetUnits: isValorant ? 30 : isAov ? 0 : 35,
              bracket_min_rr: isValorant && valorantActiveRange ? valorantActiveRange.min : undefined,
              bracket_max_rr: isValorant && valorantActiveRange ? valorantActiveRange.max : undefined,
              leaderboard_top1_rr: isValorant ? valorantMaxRR : undefined,
              lp_gain_multiplier: isAov ? 1 : lpMultiplier,
              star_breakdown: isAov && aovStarCalc ? aovStarCalc.breakdown : undefined,
              is_progressive_star: isAov && aovStarCalc ? aovStarCalc.isProgressive : false,
              is_odd_star: isAov && !isSelectedAovHighStar,
              odd_star_details: isAov && !isSelectedAovHighStar && aovOddTargetRank ? {
                startStepId: aovOddStartStep.id,
                startStepLabel: aovOddStartStep.label,
                currentStarsInDiv: aovOddCurrentStarsInDiv,
                starsToAdd: aovOddStarsToAdd,
                targetStepId: aovOddTargetRank.targetStepId,
                targetStepLabel: aovOddTargetRank.targetStepLabel,
                summaryText: aovOddTargetRank.summaryText,
              } : undefined,
              lp_gain: isAov ? null : lpGain,
              gain_analysis: isAov ? null : (checkedAccount?.gainAnalysis || null),
              queue_type: queueType,
              server,
              addons: resolvedAddons,
              roles: resolvedRoles,
              selectedRoles: resolvedRoles,
              ingame_name: checkedAccount?.riotId || null,
            }
            : {
              game: game.id.toUpperCase(),
              current_rank: isCurrentRankLocked && syncedRiotRankStep ? syncedRiotRankStep.label : currentRankObj?.label,
              desired_rank: desiredRankObj?.label,
              current_rank_id: isCurrentRankLocked && syncedRiotRankStep ? syncedRiotRankStep.id : currentRankId,
              desired_rank_id: desiredRankId,
              current_lp: !isAov && typeof checkedAccount?.lp === 'number' ? checkedAccount.lp : undefined,
              start_lp: !isAov && typeof checkedAccount?.lp === 'number' ? checkedAccount.lp : undefined,
              lp_gain: isAov ? null : lpGain,
              gain_analysis: isAov ? null : (checkedAccount?.gainAnalysis || null),
              queue_type: queueType,
              server,
              addons: resolvedAddons,
              roles: resolvedRoles,
              selectedRoles: resolvedRoles,
              ingame_name: checkedAccount?.riotId || null,
              steps_count: calculation.stepsCount,
            },
        account_credentials: isCoaching
          ? {
            platform: 'DISCORD',
            username: discordId.trim(),
            password: '',
          }
          : isDuoIngameCustom
            ? {
              platform: 'INGAME_ONLY',
              username: (ingameAccount.trim() || checkedAccount?.riotId || '').trim(),
              password: '',
            }
            : {
              platform: accountType,
              username: ingameAccount.trim(),
              password: ingamePassword.trim(),
            },
        coupon_applied: appliedCoupon ? appliedCoupon.code : null,
        note: orderNote.trim(),
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();

      if (res.ok && data.success && data.isQuoteRequest && data.order?._id) {
        toast.success('Đã gửi yêu cầu nhận báo giá! Booster sẽ sớm xem xét và báo giá cho bạn.');
        router.push(`/orders/${data.order._id}`);
      } else if (res.ok && data.success && data.requiresDirectPayment && data.order?._id) {
        setDirectCheckoutOrder({
          orderId: data.order._id,
          orderCode: data.order.orderCode,
          bankInfo: data.bankInfo || data.payment?.bankInfo || null,
        });
        toast.info('Đơn hàng đã được khởi tạo! Vui lòng quét mã VietQR để hoàn tất thanh toán.');
      } else if (res.ok && data.success) {
        toast.success('Đặt cọc và khởi tạo đơn hàng thành công!');
        router.push(`/orders/${data.order?._id || data.orderId || ''}`);
      } else {
        const isInsufficient =
          Boolean(data.insufficientBalance) ||
          (typeof data.message === 'string' && data.message.includes('Số dư ví không đủ')) ||
          (typeof data.error === 'string' && data.error.includes('Số dư ví không đủ'));

        if (isInsufficient) {
          const reqAmount = Number(data.requiredAmount) || finalDeposit || finalPrice;
          const currBal = Number(data.currentBalance ?? currentUser?.wallet_balance ?? 0);
          const missAmount = Number(data.missingAmount) || Math.max(0, reqAmount - currBal);

          setInsufficientDetails({
            requiredAmount: reqAmount,
            currentBalance: currBal,
            missingAmount: missAmount,
          });
          setDepositAmountPreset(missAmount);
          setIsInsufficientModalOpen(true);

          toast.error('Số dư ví không đủ để thanh toán', {
            description: `Bạn còn thiếu ${missAmount.toLocaleString('vi-VN')} đ để hoàn tất đơn.`,
            duration: 8000,
            action: {
              label: 'Nạp tiền ngay ➔',
              onClick: () => {
                setIsInsufficientModalOpen(true);
              },
            },
          });
        } else {
          toast.error(data.message || 'Số dư ví không đủ để giữ cọc hoặc lỗi hệ thống');
        }
      }
    } catch {
      toast.error('Có lỗi xảy ra khi tạo đơn hàng');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentTierMeta = activeTierConfig[currentRankObj.tier] || activeTierConfig.GOLD || activeTierConfig.IRON;
  const desiredTierMeta = activeTierConfig[desiredRankObj.tier] || activeTierConfig.GOLD || activeTierConfig.IRON;
  const currentRankImg = getRankImage(game.id, currentRankObj);
  const desiredRankImg = getRankImage(game.id, desiredRankObj);

  return (
    <div className="min-h-screen bg-[#070709] text-white font-sans selection:bg-blue-500/30">
      <Navbar />

      <main className="relative pt-20 sm:pt-24 pb-5 sm:pb-8 xl:pb-10 px-3 sm:px-6 max-w-7xl mx-auto">
        {/* Navigation & Breadcrumbs - Thoáng đãng, không bị bóp nghẹt trên mobile */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <BackButton fallbackUrl={`/services/${game.id}`} />
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-zinc-400 py-1 max-w-full min-w-0">
            <Link href="/services" className="hover:text-white transition-colors whitespace-nowrap">
              Sàn Dịch Vụ
            </Link>
            <ChevronRight size={13} className="text-zinc-600 shrink-0" />
            <Link href={`/services/${game.id}`} className="hover:text-white transition-colors whitespace-nowrap">
              <span className="sm:hidden">{game.shortName}</span>
              <span className="hidden sm:inline">{game.name}</span>
            </Link>
            <ChevronRight size={13} className="text-zinc-600 shrink-0" />
            <span className="text-white font-bold break-words">{renderWithStarIcon(serviceDef.name)}</span>
          </nav>
        </div>

        {/* Header Title */}
        <div className="mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-wider mb-2 max-w-full">
            <Trophy size={14} className="shrink-0" />
            <span className="truncate">{game.shortName} · {renderWithStarIcon(serviceDef.name)}</span>
          </div>
          <h1 className="text-xl sm:text-3xl font-extrabold text-white leading-tight">
            {isCoaching
              ? `Đặt Lịch Huấn Luyện Coaching ${game.shortName}`
              : serviceDef.slug === 'rank-boost'
                ? `Cày thuê rank ${game.shortName}`
                : `${serviceDef.name} ${game.shortName}`}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl leading-relaxed">
            {isCoaching
              ? 'Chọn hình thức học, khung giờ mong muốn và kết nối Discord 1 chạm cùng Coach Thách Đấu / Radiant.'
              : 'Hệ thống tự động cộng dồn chi phí theo từng bậc rank. Chọn Booster yêu thích hoặc để hệ thống tự động ghép Booster uy tín nhất.'}
          </p>
        </div>

        {/* CẤU HÌNH CHI TIẾT & BẢNG TÍNH GIÁ */}
        <div className="flex items-center gap-2.5 mb-5 sm:mb-6">
          <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
            <Sparkles size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold text-white tracking-tight">
              Cấu hình chi tiết gói dịch vụ
            </h2>
            <p className="text-xs text-zinc-400">
              {isCoaching
                ? 'Tùy chỉnh hình thức học, chọn Coach và tính toán chi phí theo thời gian thực'
                : 'Tùy chỉnh thông số cày rank, chọn Booster và tính toán chi phí theo thời gian thực'}
            </p>
          </div>
        </div>

        {/* Main Grid: Form Left (7 Cols), Summary Right (5 Cols) on Desktop (xl+) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-8 items-start">
          {/* CỘT TRÁI: FORM CẤU HÌNH DỊCH VỤ */}
          <div className="xl:col-span-7 space-y-5 sm:space-y-6 min-w-0">
            <BoosterSelectionSection
              assignedBooster={assignedBooster}
              isManualSelectBooster={isManualSelectBooster}
              setIsManualSelectBooster={setIsManualSelectBooster}
              boosterList={boosterList}
              setAssignedBooster={setAssignedBooster}
              setAppliedCoupon={setAppliedCoupon}
              setCouponCode={setCouponCode}
              setIsBoosterModalOpen={setIsBoosterModalOpen}
              handleRandomRerollBooster={handleRandomRerollBooster}
              boosterMultiplier={boosterMultiplier}
            />

            {/* 2. KHỐI CẤU HÌNH DỊCH VỤ: VISUAL RANK / POINT / MATCHES / PLACEMENTS */}
            <div className="bg-zinc-900/60 border border-white/10 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 lg:p-7 shadow-xl backdrop-blur-md space-y-5 sm:space-y-6">
              <RiotAccountCheckerSection
                isRiotGame={isRiotGame}
                isRankBoost={isRankBoost || isDuoIngameCustom}
                isPointBoost={isPointBoost}
                isPlacements={isPlacements}
                isPromotion={isPromotion}
                isLeveling={isLeveling}
                serviceSlug={serviceSlug}
                accountCheckInput={accountCheckInput}
                setAccountCheckInput={setAccountCheckInput}
                isCheckingAccount={isCheckingAccount}
                accountCheckError={accountCheckError}
                setAccountCheckError={setAccountCheckError}
                checkedAccount={checkedAccount}
                game={game}
                server={server}
                queueType={queueType}
                setQueueType={setQueueType}
                handleCheckAccountRank={handleCheckAccountRank}
              />

              {isPointBoost ? (
                <PointAndStarBoostSection
                  isPointBoost={isPointBoost}
                  isAov={isAov}
                  pointUnit={pointUnit}
                  pointTiers={pointTiers}
                  selectedPointSegment={selectedPointSegment}
                  matchingBoosterStarService={matchingBoosterStarService}
                  matchingBoosterService={matchingBoosterService}
                  aovStarCalc={aovStarCalc}
                  handleSelectPointSegment={handleSelectPointSegment}
                  isSelectedAovHighStar={isSelectedAovHighStar}
                  selectedPointTierObj={selectedPointTierObj}
                  aovOddStartStep={aovOddStartStep}
                  aovOddCurrentStarsInDiv={aovOddCurrentStarsInDiv}
                  setAovOddCurrentStarsInDiv={setAovOddCurrentStarsInDiv}
                  aovOddStarsToAdd={aovOddStarsToAdd}
                  setAovOddStarsToAdd={setAovOddStarsToAdd}
                  aovOddTiersInSegment={aovOddTiersInSegment}
                  aovOddAvailableSteps={aovOddAvailableSteps}
                  setAovOddStartStepId={setAovOddStartStepId}
                  aovOddDivisionsForCurrentTier={aovOddDivisionsForCurrentTier}
                  segmentRate={segmentRate}
                  aovOddTargetRank={aovOddTargetRank}
                  gainedPoints={gainedPoints}
                  currentPoints={currentPoints}
                  setCurrentPoints={setCurrentPoints}
                  desiredPoints={desiredPoints}
                  setDesiredPoints={setDesiredPoints}
                  isRiotGame={isRiotGame}
                  checkedAccount={checkedAccount}
                  isValorant={isValorant}
                  valorantMaxRR={valorantMaxRR}
                  valorantLeaderboardSource={valorantLeaderboardMeta.source}
                  valorantTop1Player={valorantLeaderboardMeta.top1Player}
                  activePointRange={valorantActiveRange}
                />
              ) : isCoaching ? (
                <CoachingBoostSection
                  gameCode={game.id}
                  gameName={game.name}
                  coachingType={coachingType}
                  setCoachingType={setCoachingType}
                  coachingHours={coachingHours}
                  setCoachingHours={setCoachingHours}
                  coachingUnit={matchingBoosterService?.unitName || 'Giờ'}
                  unitPrice={unitPrice}
                  discordId={discordId}
                  setDiscordId={setDiscordId}
                  coachingRiotId={coachingRiotId}
                  setCoachingRiotId={setCoachingRiotId}
                  coachingVodLink={coachingVodLink}
                  setCoachingVodLink={setCoachingVodLink}
                  selectedGoals={coachingGoals}
                  setSelectedGoals={setCoachingGoals}
                  orderNote={orderNote}
                  setOrderNote={setOrderNote}
                  coachingDate={coachingDate}
                  setCoachingDate={setCoachingDate}
                  coachingTime={coachingTime}
                  setCoachingTime={setCoachingTime}
                  currentServerObj={currentServerObj}
                  setIsServerModalOpen={setIsServerModalOpen}
                  selectedBoosterId={assignedBooster?.user?._id || assignedBooster?._id}
                  onScheduleConflictChange={setCoachingScheduleConflict}
                  onDiscordStatusChange={(connected, uname) => {
                    setIsDiscordConnected(connected);
                    if (connected && uname && !discordId.trim()) setDiscordId(uname);
                  }}
                />
              ) : isLeveling ? (
                <LevelingBoostSection
                  isLeveling={isLeveling}
                  isValorant={isValorant}
                  isRiotGame={isRiotGame}
                  currentLevel={currentLevel}
                  setCurrentLevel={setCurrentLevel}
                  desiredLevel={desiredLevel}
                  setDesiredLevel={setDesiredLevel}
                  maxLevel={levelingMaxCap}
                  unitPrice={unitPrice}
                  checkedAccount={checkedAccount}
                />
              ) : isPromotion ? (
                <PromotionSeriesSection
                  isPromotion={isPromotion}
                  selectedPromoId={selectedPromoId}
                  setSelectedPromoId={setSelectedPromoId}
                  selectedPromo={selectedPromo}
                  assignedBooster={assignedBooster}
                  matchingBoosterService={matchingBoosterService}
                  isRiotGame={isRiotGame}
                  checkedAccount={checkedAccount}
                />
              ) : isMatches ? (
                <MatchesBoostSection
                  isMatches={isMatches}
                  matchCount={matchCount}
                  setMatchCount={setMatchCount}
                  unitPrice={unitPrice}
                  queueType={queueType}
                  setQueueType={setQueueType}
                  isValorant={isValorant}
                  isAov={isAov}
                  currentServerObj={currentServerObj}
                  setIsServerModalOpen={setIsServerModalOpen}
                />
              ) : isCustomService ? (
                <CustomServiceSection
                  serviceSlug={serviceSlug}
                  serviceName={resolvedCustomServiceDef?.name || serviceDef.name}
                  serviceDesc={resolvedCustomServiceDef?.desc || serviceDef.desc}
                  pricingType={effectiveCustomPricingType}
                  unitName={
                    effectiveCustomPricingType === 'FIXED'
                      ? 'Gói'
                      : customUnitMode === 'HOUR'
                        ? 'Giờ'
                        : 'Trận'
                  }
                  unitPrice={unitPrice}
                  customUnitMode={customUnitMode}
                  setCustomUnitMode={setCustomUnitMode}
                  pricePerMatch={customPricePerMatch}
                  pricePerHour={customPricePerHour}
                  quantity={customQuantity}
                  setQuantity={setCustomQuantity}
                  customConfig={activeCustomConfig}
                  queueType={queueType}
                  setQueueType={setQueueType}
                  isValorant={isValorant}
                  isAov={isAov}
                  currentServerObj={currentServerObj}
                  setIsServerModalOpen={setIsServerModalOpen}
                  selectedChampions={addons.selectedChampions || []}
                  onOpenChampionModal={() => setIsChampionModalOpen(true)}
                  championsList={championsList}
                  topCurrentRank={topCurrentRank}
                  setTopCurrentRank={setTopCurrentRank}
                  topCurrentPower={topCurrentPower}
                  setTopCurrentPower={setTopCurrentPower}
                  topTargetBadge={topTargetBadge}
                  setTopTargetBadge={setTopTargetBadge}
                  topProofImage={topProofImage}
                  setTopProofImage={setTopProofImage}
                  isUploadingTopProof={isUploadingTopProof}
                  onUploadTopProof={handleUploadTopProof}
                  isLol={(game.id || '').toLowerCase() === 'lol'}
                  keoRankMode={keoRankMode}
                  setKeoRankMode={setKeoRankMode}
                  keoRankFromTier={keoRankFromTier}
                  setKeoRankFromTier={setKeoRankFromTier}
                  keoRankToTier={keoRankToTier}
                  setKeoRankToTier={setKeoRankToTier}
                  keoRankTierPrices={activeCustomConfig.tierTransitionPrices || null}
                  keoRankPolicyAccepted={keoRankPolicyAccepted}
                  setKeoRankPolicyAccepted={setKeoRankPolicyAccepted}
                />
              ) : isPlacements ? (
                <PlacementsBoostSection
                  isPlacements={isPlacements}
                  placementMatches={placementMatches}
                  setPlacementMatches={setPlacementMatches}
                  previousSeasonRank={previousSeasonRank}
                  setPreviousSeasonRank={setPreviousSeasonRank}
                  getPlacementTierPrice={getPlacementTierPrice}
                  placementEffectivePricePerMatch={placementEffectivePricePerMatch}
                  queueType={queueType}
                  setQueueType={setQueueType}
                  isValorant={isValorant}
                  isAov={isAov}
                  currentServerObj={currentServerObj}
                  setIsServerModalOpen={setIsServerModalOpen}
                />
              ) : (
                <RankLadderSection
                  isValorant={isValorant}
                  isAov={isAov}
                  isRiotGame={isRiotGame}
                  checkedAccount={checkedAccount}
                  isCurrentRankLocked={isCurrentRankLocked}
                  currentRankObj={currentRankObj}
                  desiredRankObj={desiredRankObj}
                  currentTierMeta={currentTierMeta}
                  desiredTierMeta={desiredTierMeta}
                  currentRankImg={currentRankImg}
                  desiredRankImg={desiredRankImg}
                  currentRankIndex={currentRankIndex}
                  desiredRankIndex={desiredRankIndex}
                  calculation={calculation}
                  handleOpenRankModal={handleOpenRankModal}
                  activeRankSteps={activeRankSteps}
                  currentRankId={currentRankId}
                  desiredRankId={desiredRankId}
                  setCurrentRankId={setCurrentRankId}
                  setDesiredRankId={setDesiredRankId}
                  assignedBooster={assignedBooster}
                  boosterStepOverrides={boosterStepOverrides}
                  effectiveRankMultiplier={effectiveRankMultiplier}
                />
              )}

              {!isCoaching && (
                <>
                  {!isCustomService && (
                    <>
                      <LpGainSection
                        isPromotion={isPromotion}
                        isAov={isAov}
                        isMatches={isMatches}
                        isPlacements={isPlacements}
                        isLeveling={isLeveling}
                        isValorant={isValorant}
                        showGainTooltip={showGainTooltip}
                        setShowGainTooltip={setShowGainTooltip}
                        activeGainOptions={activeGainOptions}
                        lpGain={lpGain}
                        setLpGain={handleSelectLpGain}
                        gainAnalysis={checkedAccount?.gainAnalysis || null}
                      />

                      <QueueAndServerSection
                        isValorant={isValorant}
                        isAov={isAov}
                        isMatches={isMatches}
                        isPlacements={isPlacements}
                        isLeveling={isLeveling}
                        queueType={queueType}
                        setQueueType={setQueueType}
                        currentServerObj={currentServerObj}
                        setIsServerModalOpen={setIsServerModalOpen}
                      />
                    </>
                  )}

                  {!isAovTopTuong && (
                  <AddonsAndRolesSection
                    addons={addons}
                    setAddons={setAddons}
                    scheduleCfg={
                      isCustomService && activeCustomConfig.allowSchedule === false
                        ? { ...scheduleCfg, enabled: false }
                        : scheduleCfg
                    }
                    specificRoleCfg={specificRoleCfg}
                    specificChampsCfg={
                      isCustomService && activeCustomConfig.requireChampionSelect
                        ? { ...specificChampsCfg, enabled: false }
                        : specificChampsCfg
                    }
                    livestreamCfg={
                      isDuoIngameCustom ? { ...livestreamCfg, enabled: false } : livestreamCfg
                    }
                    flashCfg={isDuoIngameCustom ? { ...flashCfg, enabled: false } : flashCfg}
                    duoCfg={isDuoIngameCustom || isSlotCamAcc ? { ...duoCfg, enabled: false } : duoCfg}
                    mobaLanes={mobaLanes}
                    handleToggleLane={handleToggleLane}
                    assignedBooster={assignedBooster}
                    onRerollBooster={handleRandomRerollBooster}
                    onOpenChampionModal={() => setIsChampionModalOpen(true)}
                    championsList={championsList}
                    boosterChampions={boosterChampions}
                    isValorant={isValorant}
                    isAov={isAov}
                  />
                  )}

                  {isDuoIngameCustom ? (
                    <div className="pt-3 border-t border-zinc-800/80 space-y-3.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                          Thông Tin Ingame &amp; Liên Hệ (Không Cần Mật Khẩu)
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-400">
                          Bảo mật 100% — Không giao mật khẩu
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                            {isValorant || isRiotGame ? 'Tên Ingame / Riot ID' : 'Tên Ingame (Tên nhân vật)'}{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder={isValorant || isRiotGame ? 'VD: Faker#KR1' : 'Nhập tên nhân vật in-game'}
                            value={ingameAccount || checkedAccount?.riotId || ''}
                            onChange={(e) => setIngameAccount(e.target.value)}
                            className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-semibold outline-none focus:border-emerald-500"
                          />
                        </div>

                        {activeCustomConfig.allowDiscordOptional !== false && (
                          <div>
                            <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                              Discord (Tùy chọn)
                            </label>
                            <input
                              type="text"
                              placeholder="VD: username hoặc username#1234"
                              value={customDiscordId}
                              onChange={(e) => setCustomDiscordId(e.target.value)}
                              className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-medium outline-none focus:border-cyan-500"
                            />
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                          Ghi chú thêm cho Booster (Tùy chọn)
                        </label>
                        <textarea
                          rows={2}
                          placeholder="VD: Khung giờ hay online, yêu cầu thêm..."
                          value={orderNote}
                          onChange={(e) => setOrderNote(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white outline-none focus:border-cyan-500 resize-y"
                        />
                      </div>
                    </div>
                  ) : (
                    <AccountCredentialsSection
                      accountType={accountType}
                      onSelectAccountType={(typeId) => setAccountType(typeId)}
                      activeAccountTypes={activeAccountTypes}
                      currentAccountTypeObj={currentAccountTypeObj}
                      isAov={isAov}
                      ingameAccount={ingameAccount}
                      setIngameAccount={setIngameAccount}
                      ingamePassword={ingamePassword}
                      setIngamePassword={setIngamePassword}
                      orderNote={orderNote}
                      setOrderNote={setOrderNote}
                    />
                  )}
                </>
              )}
            </div>
          </div>

          {/* CỘT PHẢI: TÓM TẮT ĐƠN HÀNG, VOUCHER, ESCROW & SUBMIT */}
          <OrderSummarySidebar
            isPromotion={isPromotion}
            isMatches={isMatches}
            isPlacements={isPlacements}
            isLeveling={isLeveling}
            currentLevel={currentLevel}
            desiredLevel={desiredLevel}
            levelingMaxCap={levelingMaxCap}
            isCoaching={isCoaching}
            coachingTypeLabel={
              COACHING_MODES.find((m) => m.id === coachingType)?.label || 'Kèm Trực Tiếp (Live)'
            }
            coachingHours={coachingHours}
            coachingUnit={matchingBoosterService?.unitName || 'Giờ'}
            discordId={isCustomService ? customDiscordId : discordId}
            isCustomService={isCustomService}
            customServiceName={resolvedCustomServiceDef?.name || serviceDef.name}
            customPricingType={
              isLolKeoRank && keoRankMode === 'BY_RANK'
                ? 'BY_RANK_TIER'
                : effectiveCustomPricingType
            }
            customUnitName={
              isLolKeoRank && keoRankMode === 'BY_RANK'
                ? `${getLolTierById(keoRankFromTier).label} ➔ ${getLolTierById(keoRankToTier).label}`
                : effectiveCustomPricingType === 'FIXED'
                  ? 'Gói'
                  : customUnitMode === 'HOUR'
                    ? 'Giờ'
                    : 'Trận'
            }
            customQuantity={customQuantity}
            isDuoIngameCustom={isDuoIngameCustom}
            isPointBoost={isPointBoost}
            isAov={isAov}
            isValorant={isValorant}
            isRankBoost={isRankBoost}
            isRiotGame={isRiotGame}
            serviceSlug={serviceSlug}
            pointUnit={pointUnit}
            matchCount={matchCount}
            placementMatches={placementMatches}
            gainedPoints={gainedPoints}
            calculation={calculation}
            selectedPromo={selectedPromo}
            queueType={queueType}
            unitPrice={unitPrice}
            currentServerObj={currentServerObj}
            previousSeasonRank={previousSeasonRank}
            placementEffectivePricePerMatch={placementEffectivePricePerMatch}
            isSelectedAovHighStar={isSelectedAovHighStar}
            selectedPointTierObj={selectedPointTierObj}
            aovOddStartStep={aovOddStartStep}
            aovOddCurrentStarsInDiv={aovOddCurrentStarsInDiv}
            aovOddStarsToAdd={aovOddStarsToAdd}
            aovOddTargetRank={aovOddTargetRank}
            currentPoints={currentPoints}
            desiredPoints={desiredPoints}
            aovStarCalc={aovStarCalc}
            segmentRate={segmentRate}
            currentTierMeta={currentTierMeta}
            currentRankObj={currentRankObj}
            desiredTierMeta={desiredTierMeta}
            desiredRankObj={desiredRankObj}
            activeGainOptions={activeGainOptions}
            lpGain={lpGain}
            accountType={accountType}
            currentAccountTypeObj={currentAccountTypeObj}
            addons={addons}
            game={game}
            couponCode={couponCode}
            setCouponCode={setCouponCode}
            handleApplyCoupon={handleApplyCoupon}
            isApplyingCoupon={isApplyingCoupon}
            appliedCoupon={appliedCoupon}
            setAppliedCoupon={setAppliedCoupon}
            discountAmount={discountAmount}
            platformFeePercent={platformFeePercent}
            serviceFee={serviceFee}
            finalPrice={finalPrice}
            finalDeposit={finalDeposit}
            effectiveDepositPercent={effectiveDepositPercent}
            isSubmitting={isSubmitting}
            isPointInvalid={isPointInvalid}
            checkedAccount={checkedAccount}
            handlePlaceOrder={handlePlaceOrder}
            isQuoteOrder={isAovTopTuong}
            quoteSummary={
              isAovTopTuong
                ? {
                    currentRank: topCurrentRank,
                    currentPower: topCurrentPower,
                    championName: (addons.selectedChampions || [])[0] || '',
                    targetBadgeLabel: getAovTopBadgeById(topTargetBadge)?.label || '',
                    targetBadgeImage: getAovTopBadgeById(topTargetBadge)?.image || '',
                  }
                : undefined
            }
          />
        </div>

        {/* Hướng dẫn chi tiết & FAQ chuẩn SEO (có JSON-LD FAQPage & BreadcrumbList) */}
        <ServiceSeoGuideAndFaq
          gameId={game.id}
          gameName={game.name}
          serviceSlug={serviceSlug}
          serviceName={
            game.defaultServices?.find((s) => s.slug === serviceSlug)?.name || serviceSlug
          }
        />

        {/* ========================================================================= */}
        {/* MODALS: CHỌN RANK, SERVER, LOẠI TÀI KHOẢN, BOOSTER                     */}
        {/* ========================================================================= */}
        <RankSelectModal
          isOpen={isRankModalOpen}
          onClose={() => setIsRankModalOpen(false)}
          rankModalTarget={rankModalTarget}
          gameId={game.id}
          isValorant={isValorant}
          isAov={isAov}
          activeTierConfig={activeTierConfig}
          activeRankSteps={activeRankSteps}
          currentRankObj={currentRankObj}
          desiredRankObj={desiredRankObj}
          currentRankIndex={currentRankIndex}
          desiredRankIndex={desiredRankIndex}
          tempTier={tempTier}
          setTempTier={setTempTier}
          tempDivision={tempDivision}
          setTempDivision={setTempDivision}
          handleConfirmRank={handleConfirmRank}
          getDivisionsForTier={getDivisionsForTier}
          findRankStepIndex={findRankStepIndex}
        />

        <ServerSelectModal
          isOpen={isServerModalOpen}
          onClose={() => setIsServerModalOpen(false)}
          server={server}
          onSelectServer={(code) => setServer(code)}
          servers={activeServers}
        />

        <BoosterSelectModal
          isOpen={isBoosterModalOpen}
          onClose={() => setIsBoosterModalOpen(false)}
          boosters={boosterList}
          assignedBooster={assignedBooster}
          onSelectBooster={handleSelectBooster}
        />

        {/* Modal Chọn Tướng / Đặc vụ Chỉ Định (+30%) */}
        <ChampionModal
          isOpen={isChampionModalOpen}
          onClose={() => setIsChampionModalOpen(false)}
          champions={championsList}
          multiSelect={true}
          maxSelect={isAovTopTuong ? 1 : 3}
          selectedIds={addons.selectedChampions || []}
          boosterChampions={boosterChampions}
          isValorant={isValorant}
          initialRoles={
            isValorant && addons.specificRole
              ? mapSelectedRolesToFilterTags(addons.selectedRoles || [], game.id)
              : []
          }
          title={
            isValorant
              ? "Chỉ định Đặc vụ Valorant (1 – 3 Đặc vụ)"
              : isAov
              ? "Chỉ định tướng Liên Quân Mobile (1 – 3 tướng)"
              : "Chỉ định tướng Liên Minh Huyền Thoại (1 – 3 tướng)"
          }
          onSelectMultiple={(selectedChamps) => {
            const names = selectedChamps.map((c) => c.name || c.id);
            setAddons((prev) => ({
              ...prev,
              specificChamps: true,
              selectedChampions: names,
            }));
            if (names.length > 0) {
              toast.success(`Đã chọn ${names.length} ${isValorant ? 'Đặc vụ' : 'tướng'} ưu tiên!`);
            }
          }}
        />

        {/* Modal Quét mã VietQR Nạp tiền Giữ Cọc trực tiếp */}
        <InsufficientBalanceModal
          isOpen={isInsufficientModalOpen}
          onClose={() => setIsInsufficientModalOpen(false)}
          requiredAmount={insufficientDetails.requiredAmount}
          currentBalance={insufficientDetails.currentBalance}
          missingAmount={insufficientDetails.missingAmount}
          orderTitle={`Cày thuê ${game.name}`}
          user={currentUser}
          onSuccess={handleDepositSuccess}
        />

        {/* Modal Quét mã VietQR Nạp tiền tại chỗ */}
        <DepositModal
          isOpen={isDepositModalOpen}
          onClose={() => setIsDepositModalOpen(false)}
          user={currentUser}
          initialAmount={depositAmountPreset}
          onSuccess={handleDepositSuccess}
        />

        {/* Modal Thanh toán trực tiếp theo mã đơn (Model B) */}
        {directCheckoutOrder && (
          <OrderDirectCheckoutModal
            open={Boolean(directCheckoutOrder)}
            onOpenChange={(open) => {
              if (!open) setDirectCheckoutOrder(null);
            }}
            orderId={directCheckoutOrder.orderId}
            orderCode={directCheckoutOrder.orderCode}
            bankInfo={directCheckoutOrder.bankInfo}
            onPaid={() => {
              const targetOrderId = directCheckoutOrder.orderId;
              setDirectCheckoutOrder(null);
              router.push(`/orders/${targetOrderId}`);
            }}
          />
        )}
      </main>
    </div>
  );
}

export default function ServiceBookingPage() {
  return (
    <Suspense
      fallback={<BarLoader fullScreen className="bg-[#070709]" />}
    >
      <ServiceBookingContent />
    </Suspense>
  );
}
