import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Shield,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Search,
  Loader2,
  AlertTriangle,
  Zap,
  ArrowRight,
  Swords,
  RefreshCw,
  X,
} from 'lucide-react';
import { getRankImage } from '@/lib/rank-calculator';
import { GameDefinition } from '@/lib/games';
import SmartSearchHistoryDropdown, { SearchHistoryItem } from '@/components/common/SmartSearchHistoryDropdown';

interface RiotAccountCheckerSectionProps {
  isRiotGame: boolean;
  isRankBoost: boolean;
  isPointBoost: boolean;
  isPlacements?: boolean;
  isPromotion?: boolean;
  isLeveling?: boolean;
  serviceSlug: string;
  accountCheckInput: string;
  setAccountCheckInput: (val: string) => void;
  isCheckingAccount: boolean;
  accountCheckError: string;
  setAccountCheckError: (val: string) => void;
  checkedAccount: {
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
    lastSeasonRank?: string | null;
    accountLevel?: number | null;
    minRankedLevel?: number;
  } | null;
  game: GameDefinition;
  server: string;
  queueType: string;
  setQueueType: (val: string) => void;
  handleCheckAccountRank: (targetOrEvent?: string | React.FormEvent, silent?: boolean) => void;
}

export function RiotAccountCheckerSection({
  isRiotGame,
  isRankBoost,
  isPointBoost,
  isPlacements = false,
  isPromotion = false,
  isLeveling = false,
  serviceSlug,
  accountCheckInput,
  setAccountCheckInput,
  isCheckingAccount,
  accountCheckError,
  setAccountCheckError,
  checkedAccount,
  game,
  server,
  queueType,
  setQueueType,
  handleCheckAccountRank,
}: RiotAccountCheckerSectionProps) {
  const [recentSearches, setRecentSearches] = useState<SearchHistoryItem[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const inputWrapperRef = useRef<HTMLDivElement>(null);

  // Đọc lịch sử từ localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('recent_riot_searches');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setRecentSearches(parsed);
          }
        } else {
          setRecentSearches([]);
        }
      } catch {}
    }
  }, []);

  const saveRecent = (items: SearchHistoryItem[]) => {
    setRecentSearches(items);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('recent_riot_searches', JSON.stringify(items));
      } catch {}
    }
  };

  // Tự động lưu tài khoản khi tra cứu thành công
  useEffect(() => {
    if (checkedAccount && checkedAccount.riotId) {
      setRecentSearches((prev) => {
        const filtered = prev.filter(
          (item) => item.riotId.toLowerCase() !== checkedAccount.riotId.toLowerCase()
        );
        const newItem: SearchHistoryItem = {
          id: Date.now().toString(),
          riotId: checkedAccount.riotId,
          server: server || 'VN',
          tier: checkedAccount.tier,
          rank: checkedAccount.rank,
          isFavorite: prev.find((p) => p.riotId.toLowerCase() === checkedAccount.riotId.toLowerCase())?.isFavorite || false,
          timestamp: Date.now(),
        };
        const updated = [newItem, ...filtered].slice(0, 10);
        if (typeof window !== 'undefined') {
          localStorage.setItem('recent_riot_searches', JSON.stringify(updated));
        }
        return updated;
      });
    }
  }, [checkedAccount, server]);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inputWrapperRef.current && !inputWrapperRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectItem = (item: SearchHistoryItem) => {
    setAccountCheckInput(item.riotId);
    setIsDropdownOpen(false);
    setTimeout(() => {
      const form = inputWrapperRef.current?.closest('form');
      if (form) {
        form.requestSubmit();
      }
    }, 50);
  };

  const handleRemoveItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = recentSearches.filter((item) => item.id !== id);
    saveRecent(updated);
  };

  const handleToggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = recentSearches.map((item) =>
      item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
    );
    saveRecent(updated);
  };

  const handleClearAll = () => {
    saveRecent([]);
  };

  if (
    !isRiotGame ||
    (!isRankBoost && !isPointBoost && !isPlacements && !isPromotion && !isLeveling && serviceSlug !== 'net-wins')
  ) {
    return null;
  }

  const gameIdLower = (game.id || '').toLowerCase();
  const isLol = gameIdLower === 'lol';
  const isValorant = gameIdLower === 'valorant';
  const unitLabel = isValorant ? 'RR' : 'LP';
  const minRankedLevel = checkedAccount?.minRankedLevel || (isValorant ? 20 : 30);
  const hasLevel = typeof checkedAccount?.accountLevel === 'number' && Number.isFinite(checkedAccount.accountLevel);
  const isUnderRankedLevel = Boolean(
    checkedAccount && hasLevel && (checkedAccount.accountLevel as number) < minRankedLevel
  );

  const formatAccountRankDisplay = (acc: NonNullable<RiotAccountCheckerSectionProps['checkedAccount']>) => {
    const rawTier = (acc.tier || '').toUpperCase();
    if (isValorant) {
      if (rawTier === 'RADIANT') return 'Radiant';
      if (rawTier === 'UNRANKED' || rawTier === 'UNRATED' || !rawTier) return 'Unrated';
      const capTier = rawTier.charAt(0) + rawTier.slice(1).toLowerCase();
      return acc.rank ? `${capTier} ${acc.rank}` : capTier;
    }
    return ['MASTER', 'GRANDMASTER', 'CHALLENGER', 'RADIANT'].includes(rawTier)
      ? acc.tierVi
      : `${acc.tierVi}${acc.rank ? ' ' + acc.rank : ''}`;
  };

  const isUnranked = Boolean(
    checkedAccount &&
      ['UNRATED', 'UNRANKED', ''].includes(String(checkedAccount.tier || '').toUpperCase().trim())
  );

  // Điều kiện hợp lệ theo từng gói dịch vụ:
  // - Nếu Level < 20 (Valorant) hoặc < 30 (LMHT) -> CHẶN ở cả Rank Boost, Point Boost lẫn Placements (phải cày Level trước)
  // - Nếu là Placements -> Hợp lệ khi đủ Level & đang Unrated/Unranked (nếu đã có Rank rồi -> gợi ý sang Rank Boost)
  // - Nếu là Rank Boost / Point Boost -> Chặn Unrated/Unranked & kiểm tra ngưỡng bậc Rank
  const isAccountEligible = checkedAccount
    ? isLeveling
      ? isUnderRankedLevel
      : isUnderRankedLevel
        ? false
        : isPlacements
          ? isUnranked
          : isUnranked
            ? false
            : isPromotion
              ? isLol &&
                ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND'].includes(checkedAccount.tier) &&
                checkedAccount.rank === 'I'
              : isPointBoost
                ? isLol
                  ? ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier)
                  : isValorant
                    ? ['IMMORTAL', 'RADIANT'].includes(checkedAccount.tier)
                    : true
                : isLol
                  ? !['GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier)
                  : isValorant
                    ? checkedAccount.tier !== 'RADIANT'
                    : true
    : true;

  return (
    <div
      id="riot-account-check-box"
      className="p-3.5 sm:p-5 rounded-2xl bg-zinc-950/80 border border-blue-500/30 shadow-[0_0_25px_rgba(59,130,246,0.08)] space-y-4 relative backdrop-blur-sm z-30"
    >
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500/60 to-transparent pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0 shadow-inner">
            <ShieldCheck size={18} />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs sm:text-sm font-extrabold text-white">
                Kiểm Tra Thông Tin Tài Khoản Riot
              </span>
              <span className="text-red-500 font-black text-sm">*</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-500/15 text-red-400 border border-red-500/30">
                Bắt buộc
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Nhập Ingame # Tagline để tự động nhận diện bậc Rank &amp; Điểm {unitLabel} chính xác từ Riot Games (Bắt buộc để tránh nhập sai)
            </p>
          </div>
        </div>

        {checkedAccount ? (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-auto">
            <CheckCircle2 size={12} className="shrink-0" /> Đã đồng bộ thông tin
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-auto">
            <AlertCircle size={12} className="shrink-0" /> Chưa xác thực
          </span>
        )}
      </div>

      {/* Ô nhập Tra cứu tự động (Full-width, không trùng lặp nút loading) */}
      <form
        onSubmit={(e) => {
          if (accountCheckInput.trim()) {
            const clean = accountCheckInput.trim();
            setRecentSearches((prev) => {
              const filtered = prev.filter(
                (item) => item.riotId.toLowerCase() !== clean.toLowerCase()
              );
              const newItem: SearchHistoryItem = {
                id: Date.now().toString(),
                riotId: clean,
                server: server || 'VN',
                isFavorite: prev.find((p) => p.riotId.toLowerCase() === clean.toLowerCase())?.isFavorite || false,
                timestamp: Date.now(),
              };
              const updated = [newItem, ...filtered].slice(0, 10);
              if (typeof window !== 'undefined') {
                localStorage.setItem('recent_riot_searches', JSON.stringify(updated));
              }
              return updated;
            });
          }
          setIsDropdownOpen(false);
          handleCheckAccountRank(e, false);
        }}
        className="relative z-30"
      >
        <div
          ref={inputWrapperRef}
          className="relative w-full h-11 bg-zinc-900/90 border border-zinc-800 rounded-xl px-3 flex items-center gap-2 focus-within:border-cyan-500 focus-within:ring-1 focus-within:ring-cyan-500/30 transition-all"
        >
          <Search size={16} className="text-zinc-500 shrink-0 pointer-events-none" />
          <input
            type="text"
            value={accountCheckInput}
            onFocus={() => setIsDropdownOpen(true)}
            onChange={(e) => {
              setAccountCheckInput(e.target.value);
              setIsDropdownOpen(true);
              if (accountCheckError) setAccountCheckError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setIsDropdownOpen(false);
            }}
            placeholder={
              isValorant
                ? 'RiotID#Tagline — tự động kiểm tra'
                : 'Ingame#Tagline — tự động kiểm tra'
            }
            className="flex-1 min-w-0 h-full bg-transparent text-base sm:text-sm text-white placeholder-zinc-500 outline-none font-medium"
          />

          {/* Trạng thái & thao tác nằm trong flex flow — tuyệt đối không đè lên text */}
          <div className="flex items-center gap-1 shrink-0">
            {isCheckingAccount ? (
              <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 text-[11px] font-semibold select-none whitespace-nowrap">
                <Loader2 size={12} className="animate-spin shrink-0" />
                <span className="sm:hidden">Đang tải...</span>
                <span className="hidden sm:inline">Đang đồng bộ...</span>
              </div>
            ) : checkedAccount && accountCheckInput.trim().toLowerCase() === checkedAccount.riotId.toLowerCase() ? (
              <>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-semibold select-none">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span className="hidden sm:inline">Hợp lệ</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCheckAccountRank(accountCheckInput.trim(), false)}
                  title="Làm mới dữ liệu từ Riot Games"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-cyan-400 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                >
                  <RefreshCw size={13} />
                </button>
              </>
            ) : null}

            {!isCheckingAccount && accountCheckInput.trim() && (
              <button
                type="button"
                onClick={() => {
                  setAccountCheckInput('');
                  setAccountCheckError('');
                  setIsDropdownOpen(true);
                }}
                title="Xóa để nhập tài khoản khác"
                className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Dropdown Lịch Sử Tìm Kiếm Kiểu OP.GG */}
          <SmartSearchHistoryDropdown
            isOpen={isDropdownOpen}
            onClose={() => setIsDropdownOpen(false)}
            query={accountCheckInput}
            recentItems={recentSearches}
            onSelect={handleSelectItem}
            onRemove={handleRemoveItem}
            onToggleFavorite={handleToggleFavorite}
            onClearAll={handleClearAll}
          />
        </div>
      </form>

      {/* Thông báo lỗi validation nếu không có checkedAccount */}
      {accountCheckError && !checkedAccount && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
          <AlertCircle size={16} className="text-rose-400 shrink-0" />
          <span className="font-semibold">{accountCheckError}</span>
        </div>
      )}

      {/* Card hiển thị kết quả kiểm tra thành công */}
      {checkedAccount && (
        <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
          <div
            className={`p-3.5 sm:p-4 rounded-xl bg-zinc-900/90 border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
              isAccountEligible ? 'border-emerald-500/30' : 'border-amber-500/40'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-black/60 border border-white/10 flex items-center justify-center p-1 relative shadow-inner shrink-0">
                {isUnranked ? (
                  <Shield className="w-6 h-6 text-zinc-400" />
                ) : (
                  <img
                    src={getRankImage(game.id, { tier: checkedAccount.tier, division: checkedAccount.rank })}
                    alt={formatAccountRankDisplay(checkedAccount)}
                    onError={(e) => {
                      const fallback =
                        isValorant
                          ? '/images/valorant/Iron_1_Rank.png'
                          : '/images/ranks/iron.png';
                      if (e.currentTarget.src !== window.location.origin + fallback) {
                        e.currentTarget.src = fallback;
                      }
                    }}
                    className="w-10 h-10 object-contain drop-shadow"
                  />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-white">{checkedAccount.riotId}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
                    {server || 'VN'}
                  </span>
                  {hasLevel && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border ${
                        isUnderRankedLevel
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                          : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                      }`}
                    >
                      Lv. {checkedAccount.accountLevel}
                    </span>
                  )}
                  {!isLeveling && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                      {checkedAccount.queueName}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-x-2.5 gap-y-1 mt-1 text-xs text-zinc-400 flex-wrap">
                  <span className={`font-bold whitespace-nowrap ${isUnranked ? 'text-zinc-300' : 'text-amber-400'}`}>
                    {formatAccountRankDisplay(checkedAccount)}
                  </span>
                  {!isUnranked && (
                    <span className="font-mono text-cyan-400 font-bold whitespace-nowrap">
                      {checkedAccount.lp} {unitLabel}
                    </span>
                  )}
                  {checkedAccount.wins + checkedAccount.losses > 0 && (
                    <span className="text-zinc-400 whitespace-nowrap">
                      {checkedAccount.wins}W / {checkedAccount.losses}L (
                      {Math.round((checkedAccount.wins / (checkedAccount.wins + checkedAccount.losses)) * 100)}%)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-800/80">
              {isAccountEligible ? (
                <div className="text-[11px] text-emerald-400 font-medium flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 shadow-sm">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>
                    {isLeveling
                      ? `Đủ điều kiện Cày Cấp (Lv. ${checkedAccount.accountLevel} → ${minRankedLevel})`
                      : isPlacements
                        ? `Đủ điều kiện Phân Hạng${hasLevel ? ` (Lv. ${checkedAccount.accountLevel})` : ''}`
                        : isPromotion
                          ? `Đủ điều kiện Thăng Hạng (${checkedAccount.tierVi} I)`
                          : isPointBoost
                            ? `Đã khóa & tự động điền Điểm ${unitLabel}`
                            : 'Đã tự động chọn Rank hiện tại'}
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-amber-400 font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 shadow-sm">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>
                    {isLeveling
                      ? `Đã đạt Level ${checkedAccount.accountLevel ?? `${minRankedLevel}+`} (Đã mở khóa Rank)`
                      : isUnderRankedLevel
                        ? `Chưa mở khóa Xếp Hạng (Lv. ${checkedAccount.accountLevel}/${minRankedLevel})`
                        : isPlacements && !isUnranked
                          ? 'Tài khoản đã phân hạng xong mùa này'
                          : isUnranked
                            ? isValorant
                              ? 'Tài khoản chưa có Rank (Unrated)'
                              : 'Chưa có Rank mùa này (Unranked)'
                            : isPromotion
                              ? 'Chỉ áp dụng cho tài khoản đang ở Bậc I'
                              : isPointBoost
                                ? isValorant
                                  ? 'Yêu cầu bậc Immortal 1 trở lên'
                                  : 'Chưa đủ điều kiện Cày Điểm LP'
                                : 'Vượt quá mức Rank tối đa'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* BANNER DÀNH RIÊNG CHO GÓI CÀY CẤP ĐỘ (LEVELING): TÀI KHOẢN ĐÃ ĐẠT LEVEL >= 30 (LMHT) / >= 20 (VALORANT) */}
          {isLeveling && !isUnderRankedLevel && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-zinc-950 border border-amber-500/40 text-amber-200 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-amber-300 text-sm">
                    Tài khoản {checkedAccount.riotId} hiện đã đạt Level {checkedAccount.accountLevel ?? `${minRankedLevel}+`} (≥ Level {minRankedLevel})
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    Gói <strong className="text-white">Cày Cấp Độ 1–{minRankedLevel}</strong> chỉ áp dụng cho tài khoản dưới{' '}
                    <strong className="text-amber-400">Level {minRankedLevel}</strong> chưa mở khóa Đấu Xếp Hạng. Tài khoản của bạn đã đủ cấp độ đánh Rank — vui lòng chuyển sang gói dịch vụ phù hợp bên dưới!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-500/20">
                <Link
                  href={
                    isUnranked
                      ? `/services/${gameIdLower}/placements?ingame=${encodeURIComponent(checkedAccount.riotId)}`
                      : (isLol && ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier)) ||
                          (isValorant && ['IMMORTAL', 'RADIANT'].includes(checkedAccount.tier))
                        ? `/services/${gameIdLower}/net-wins?ingame=${encodeURIComponent(checkedAccount.riotId)}`
                        : `/services/${gameIdLower}/rank-boost?ingame=${encodeURIComponent(checkedAccount.riotId)}`
                  }
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap size={14} />
                  <span>
                    {isUnranked
                      ? 'Chuyển sang gói Phân Hạng (5 Trận)'
                      : (isLol && ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier)) ||
                          (isValorant && ['IMMORTAL', 'RADIANT'].includes(checkedAccount.tier))
                        ? `Chuyển sang gói Cày Điểm ${unitLabel}`
                        : 'Chuyển sang gói Cày Cấp Bậc Rank'}
                  </span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}

          {/* BANNER ƯU TIÊN CAO NHẤT: TÀI KHOẢN CHƯA ĐỦ LEVEL MỞ KHÓA XẾP HẠNG (Lv < 20 Valorant / Lv < 30 LMHT) — Chỉ hiện ở các gói Ranked */}
          {!isLeveling && isUnderRankedLevel && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/45 via-amber-950/25 to-zinc-950 border border-rose-500/40 text-rose-200 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-rose-300 text-sm">
                    Tài khoản {checkedAccount.riotId} hiện mới đạt Level {checkedAccount.accountLevel} (Yêu cầu tối thiểu Level {minRankedLevel})
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    Trong <strong className="text-white">{isValorant ? 'Valorant' : 'Liên Minh Huyền Thoại'}</strong>, tài khoản phải đạt tối thiểu{' '}
                    <strong className="text-amber-400">Level {minRankedLevel}</strong> mới mở khóa chế độ Đấu Xếp Hạng (Competitive / Ranked).
                    Hiện tại tài khoản chưa thể dùng gói <strong className="text-white">Cày Rank</strong> hay <strong className="text-white">Phân Hạng</strong> — vui lòng sử dụng gói{' '}
                    <strong className="text-cyan-400">Cày Cấp {minRankedLevel} Mở Khóa Xếp Hạng</strong> trước nhé!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-rose-500/20">
                <Link
                  href={`/services/${gameIdLower}/leveling?ingame=${encodeURIComponent(checkedAccount.riotId)}&level=${checkedAccount.accountLevel}`}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap size={14} />
                  <span>Chuyển sang gói Cày Cấp {minRankedLevel} Mở Khóa Rank</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}

          {/* BANNER ĐIỀU HƯỚNG UX KHI Ở TRANG PLACEMENTS NHƯNG TÀI KHOẢN ĐÃ CÓ RANK MÙA NÀY */}
          {!isUnderRankedLevel && isPlacements && !isUnranked && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/40 via-cyan-900/20 to-zinc-950 border border-cyan-500/40 text-cyan-200 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle size={18} className="text-cyan-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-cyan-300 text-sm">
                    Tài khoản đã hoàn thành Phân Hạng mùa này: {formatAccountRankDisplay(checkedAccount)} ({checkedAccount.lp} {unitLabel})
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    Tài khoản của bạn đã có bậc Rank hiện tại nên không cần đánh Phân Hạng nữa. Bạn có thể chuyển sang gói{' '}
                    <strong className="text-cyan-400">Cày Cấp Bậc Rank</strong> để leo hạng tiếp!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-cyan-500/20">
                <Link
                  href={`/services/${gameIdLower}/rank-boost?ingame=${encodeURIComponent(checkedAccount.riotId)}`}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap size={14} />
                  <span>Chuyển sang gói Cày Cấp Bậc Rank</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}

          {/* BANNER ĐIỀU HƯỚNG UX UNRATED / UNRANKED (Chỉ hiện khi ĐỦ LEVEL ở gói Rank Boost / Point Boost / Promotion, KHÔNG lặp ở Leveling & Placements) */}
          {!isUnderRankedLevel && !isPlacements && !isLeveling && isUnranked && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-zinc-950 border border-amber-500/40 text-amber-200 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <div className="font-bold text-amber-300 text-sm">
                    Tài khoản {checkedAccount.riotId} hiện chưa có bậc Rank ({isValorant ? 'Unrated' : 'Chưa xếp hạng'})
                    {checkedAccount.lastSeasonRank ? ` · Mùa trước: ${checkedAccount.lastSeasonRank}` : ''}
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    Gói <strong className="text-white">{isPointBoost ? `Cày Điểm ${unitLabel}` : 'Cày Cấp Bậc Rank'}</strong> yêu cầu tài khoản đã hoàn tất phân hạng và có bậc Rank hiện tại rõ ràng. Có 2 khả năng xảy ra:
                  </p>
                  <ul className="text-zinc-300 text-[11px] leading-relaxed space-y-1 list-disc pl-4">
                    <li>
                      Tài khoản <strong className="text-amber-300">chưa đánh đủ 5 trận Phân Hạng</strong> trong mùa mới → vui lòng chuyển sang gói <strong className="text-cyan-400">Phân Hạng (5 Trận)</strong> trước.
                    </li>
                    <li>
                      Nếu bạn chắc chắn nick đã có Rank, hãy kiểm tra lại <strong className="text-white">đúng tựa game</strong> ({isValorant ? 'Valorant' : 'LMHT'}) và <strong className="text-white">đúng cụm máy chủ</strong> (hiện đang chọn: <span className="font-mono text-cyan-300">{server || 'VN'}</span>).
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-500/20">
                <Link
                  href={`/services/${gameIdLower}/placements?ingame=${encodeURIComponent(checkedAccount.riotId)}${
                    checkedAccount.lastSeasonRank
                      ? `&prevRank=${encodeURIComponent(checkedAccount.lastSeasonRank.split(/\s+/)[0].toUpperCase())}`
                      : ''
                  }`}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap size={14} />
                  <span>Chuyển sang gói Phân Hạng (5 Trận)</span>
                  <ArrowRight size={13} />
                </Link>

                {isValorant && (
                  <Link
                    href={`/services/valorant/leveling?ingame=${encodeURIComponent(checkedAccount.riotId)}`}
                    className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs inline-flex items-center gap-1.5 border border-white/10 active:scale-95 transition-all"
                  >
                    <span>Cày Level 20 Mở Khóa Rank</span>
                    <ArrowRight size={13} />
                  </Link>
                )}

                {isLol &&
                  checkedAccount.allLeagues?.some(
                    (l: any) =>
                      !['UNRANKED', 'UNRATED', ''].includes(String(l.tier || '').toUpperCase()) &&
                      l.queueType !== (queueType === 'FLEX' ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5')
                  ) && (
                    <button
                      type="button"
                      onClick={() => setQueueType(queueType === 'FLEX' ? 'SOLO_DUO' : 'FLEX')}
                      className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs inline-flex items-center gap-1.5 border border-white/10 active:scale-95 transition-all cursor-pointer"
                    >
                      <Swords size={13} className="text-cyan-400" />
                      <span>Chuyển sang {queueType === 'FLEX' ? 'Đơn / Đôi' : 'Linh Hoạt'} (Đã có Rank)</span>
                    </button>
                  )}
              </div>
            </div>
          )}

          {/* BANNER ĐIỀU HƯỚNG UX VALORANT 1: Khách chọn Cày Điểm RR nhưng Rank < Immortal 1 (đã có Rank & đủ level) */}
          {!isUnderRankedLevel && !isUnranked && isPointBoost && isValorant && !['IMMORTAL', 'RADIANT'].includes(checkedAccount.tier) && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-zinc-950 border border-amber-500/40 text-amber-200 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-amber-300 text-sm">
                    Tài khoản Valorant hiện đang là {formatAccountRankDisplay(checkedAccount)} ({checkedAccount.lp} RR)
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    Gói dịch vụ <strong className="text-white">Cày Điểm RR (Immortal / Radiant)</strong> chỉ áp dụng cho tài khoản từ bậc{' '}
                    <strong className="text-amber-400">Immortal 1 trở lên</strong> (RR tích lũy). Nếu bạn muốn cày từ{' '}
                    <strong className="text-white">{formatAccountRankDisplay(checkedAccount)}</strong> lên Immortal 1, vui lòng chuyển sang gói{' '}
                    <strong className="text-cyan-400">Cày Cấp Bậc Rank</strong>!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-500/20">
                <Link
                  href={`/services/valorant/rank-boost?ingame=${encodeURIComponent(checkedAccount.riotId)}`}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap size={14} />
                  <span>Chuyển sang gói Cày Cấp Bậc Rank</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}

          {/* BANNER ĐIỀU HƯỚNG UX VALORANT 2: Khách chọn Cày Rank nhưng tài khoản đã là Radiant */}
          {isRankBoost && isValorant && checkedAccount.tier === 'RADIANT' && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/40 via-cyan-900/20 to-zinc-950 border border-cyan-500/40 text-cyan-200 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle size={18} className="text-cyan-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-cyan-300 text-sm">
                    Tài khoản Valorant hiện đã đạt bậc Radiant ({checkedAccount.lp} RR)
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    Gói <strong className="text-white">Cày Cấp Bậc Rank</strong> chỉ áp dụng cho bậc dưới Radiant. Vui lòng chuyển sang gói{' '}
                    <strong className="text-cyan-400">Cày Điểm RR (Immortal / Radiant)</strong> để leo thêm điểm RR!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-cyan-500/20">
                <Link
                  href={`/services/valorant/net-wins?ingame=${encodeURIComponent(checkedAccount.riotId)}`}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap size={14} />
                  <span>Chuyển sang gói Cày Điểm RR</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}

          {/* BANNER ĐIỀU HƯỚNG UX 1: Khách chọn Cày Điểm LP nhưng Rank ở chế độ này < Cao Thủ (đã có Rank & đủ level) */}
          {!isUnderRankedLevel && !isUnranked && isPointBoost && (game.id || '').toLowerCase() === 'lol' && !['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier) && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-zinc-950 border border-amber-500/40 text-amber-200 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-amber-300 text-sm">
                    Tài khoản ở chế độ {checkedAccount.queueName} hiện là {checkedAccount.tierVi} {checkedAccount.rank} ({checkedAccount.lp} LP)
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    Gói dịch vụ <strong className="text-white">Cày Điểm LP (Net Wins)</strong> trong LMHT chỉ áp dụng cho bậc <strong className="text-amber-400">Cao Thủ (Master) trở lên</strong> vì điểm LP tích lũy vô hạn.
                    Nếu bạn muốn cày từ <strong className="text-white">{checkedAccount.tierVi} {checkedAccount.rank}</strong> lên Cao Thủ, vui lòng chuyển sang gói <strong className="text-cyan-400">Cày Cấp Bậc Rank</strong>!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-500/20">
                <Link
                  href={`/services/lol/rank-boost?queueType=${queueType}&ingame=${encodeURIComponent(checkedAccount.riotId)}`}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap size={14} />
                  <span>Chuyển sang gói Cày Cấp Bậc Rank</span>
                  <ArrowRight size={13} />
                </Link>

                {checkedAccount.allLeagues?.some(
                  (l: any) =>
                    ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes((l.tier || '').toUpperCase()) &&
                    l.queueType !== (queueType === 'FLEX' ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5')
                ) && (
                  <button
                    type="button"
                    onClick={() => setQueueType(queueType === 'FLEX' ? 'SOLO_DUO' : 'FLEX')}
                    className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs inline-flex items-center gap-1.5 border border-white/10 active:scale-95 transition-all"
                  >
                    <Swords size={13} className="text-cyan-400" />
                    <span>Chuyển sang {queueType === 'FLEX' ? 'Đơn / Đôi' : 'Linh Hoạt'} (Có bậc Cao Thủ+)</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* BANNER ĐIỀU HƯỚNG UX 3: Gói Cày Chuỗi Thăng Hạng (Promotion) cho LMHT — Bắt buộc Bậc I (IRON I -> DIAMOND I) */}
          {!isUnderRankedLevel && !isUnranked && isPromotion && isLol && (() => {
            const PROMO_ELIGIBLE_TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND'];
            const isApexTier = ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier);
            const isDivisionOne = PROMO_ELIGIBLE_TIERS.includes(checkedAccount.tier) && checkedAccount.rank === 'I';
            const otherQueueHasDivOne = checkedAccount.allLeagues?.some((l: any) => {
              const t = String(l.tier || '').toUpperCase();
              const r = String(l.rank || '').toUpperCase();
              return (
                PROMO_ELIGIBLE_TIERS.includes(t) &&
                r === 'I' &&
                l.queueType !== (queueType === 'FLEX' ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5')
              );
            });

            if (isDivisionOne) {
              return (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong className="text-emerald-300 font-bold">
                      Đủ điều kiện đặt gói Thăng Hạng ({checkedAccount.tierVi} I — {checkedAccount.lp} LP)
                    </strong>
                    <p className="text-zinc-300 text-[11px] mt-0.5">
                      Hệ thống đã tự động khóa đúng lộ trình thăng hạng cho tài khoản của bạn.
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-zinc-950 border border-amber-500/40 text-amber-200 text-xs space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold text-amber-300 text-sm">
                      Tài khoản ở chế độ {checkedAccount.queueName} hiện là{' '}
                      {checkedAccount.tierVi}
                      {checkedAccount.rank ? ` ${checkedAccount.rank}` : ''} ({checkedAccount.lp} LP) — Chưa đủ điều kiện Thăng Hạng
                    </div>
                    <p className="text-zinc-300 text-[11px] leading-relaxed">
                      {isApexTier ? (
                        <>
                          Gói <strong className="text-white">Cày Thăng Hạng</strong> chỉ áp dụng cho các bậc{' '}
                          <strong className="text-amber-400">Sắt I → Kim Cương I</strong>. Tài khoản của bạn đã đạt{' '}
                          <strong className="text-cyan-400">{checkedAccount.tierVi}</strong>, vui lòng chuyển sang gói{' '}
                          <strong className="text-cyan-400">Cày Điểm LP (Net Wins)</strong>!
                        </>
                      ) : (
                        <>
                          Gói <strong className="text-white">Cày Thăng Hạng (Promotion)</strong> chỉ áp dụng cho tài khoản đang ở{' '}
                          <strong className="text-amber-400">Bậc I</strong> (ví dụ Bạch Kim I, Lục Bảo I, Kim Cương I). Hiện tài khoản đang ở{' '}
                          <strong className="text-white">
                            {checkedAccount.tierVi} {checkedAccount.rank}
                          </strong>
                          , vui lòng chuyển sang gói <strong className="text-cyan-400">Cày Cấp Bậc Rank</strong>!
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-500/20">
                  <Link
                    href={
                      isApexTier
                        ? `/services/lol/net-wins?queueType=${queueType}&ingame=${encodeURIComponent(checkedAccount.riotId)}`
                        : `/services/lol/rank-boost?queueType=${queueType}&ingame=${encodeURIComponent(checkedAccount.riotId)}`
                    }
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                  >
                    <Zap size={14} />
                    <span>{isApexTier ? 'Chuyển sang gói Cày Điểm LP' : 'Chuyển sang gói Cày Cấp Bậc Rank'}</span>
                    <ArrowRight size={13} />
                  </Link>

                  {otherQueueHasDivOne && (
                    <button
                      type="button"
                      onClick={() => setQueueType(queueType === 'FLEX' ? 'SOLO_DUO' : 'FLEX')}
                      className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs inline-flex items-center gap-1.5 border border-white/10 active:scale-95 transition-all cursor-pointer"
                    >
                      <Swords size={13} className="text-cyan-400" />
                      <span>
                        Chuyển sang {queueType === 'FLEX' ? 'Đơn / Đôi' : 'Linh Hoạt'} (Đang ở Bậc I)
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* BANNER ĐIỀU HƯỚNG UX 2: Khách chọn Cày Cấp Bậc Rank nhưng Rank ở chế độ này > Cao Thủ */}
          {isRankBoost && (game.id || '').toLowerCase() === 'lol' && ['GRANDMASTER', 'CHALLENGER'].includes(checkedAccount.tier) && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/40 via-cyan-900/20 to-zinc-950 border border-cyan-500/40 text-cyan-200 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle size={18} className="text-cyan-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-cyan-300 text-sm">
                    Tài khoản ở chế độ {checkedAccount.queueName} hiện là {checkedAccount.tierVi} ({checkedAccount.lp} LP)
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    Gói <strong className="text-white">Cày Cấp Bậc Rank</strong> chỉ áp dụng từ bậc <strong className="text-cyan-400">Cao Thủ trở xuống</strong>.
                    Tài khoản của bạn đã đạt <strong className="text-amber-400">{checkedAccount.tierVi}</strong>, vui lòng chuyển sang gói <strong className="text-cyan-400">Cày Điểm LP (Net Wins)</strong> để cày thêm điểm!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-cyan-500/20">
                <Link
                  href={`/services/lol/net-wins?queueType=${queueType}&ingame=${encodeURIComponent(checkedAccount.riotId)}`}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap size={14} />
                  <span>Chuyển sang gói Cày Điểm LP</span>
                  <ArrowRight size={13} />
                </Link>

                {checkedAccount.allLeagues?.some(
                  (l: any) =>
                    !['GRANDMASTER', 'CHALLENGER'].includes((l.tier || '').toUpperCase()) &&
                    l.queueType !== (queueType === 'FLEX' ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5')
                ) && (
                  <button
                    type="button"
                    onClick={() => setQueueType(queueType === 'FLEX' ? 'SOLO_DUO' : 'FLEX')}
                    className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs inline-flex items-center gap-1.5 border border-white/10 active:scale-95 transition-all"
                  >
                    <Swords size={13} className="text-cyan-400" />
                    <span>Chuyển sang {queueType === 'FLEX' ? 'Đơn / Đôi' : 'Linh Hoạt'} (&le; Cao Thủ)</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default RiotAccountCheckerSection;
