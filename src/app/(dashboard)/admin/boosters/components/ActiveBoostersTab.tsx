'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Star,
  Trophy,
  ExternalLink,
  Trash2,
  Plus,
  Edit,
  ShieldCheck,
  Ban,
  UserPlus,
  User as UserIcon,
  FlaskConical,
  Loader2,
  X,
  Gamepad2,
  AlertTriangle,
  ArrowUpDown,
} from 'lucide-react';
import { toast } from 'sonner';
import BarLoader from '@/components/ui/BarLoader';
import UserSelectDropdown, { AdminUserItem } from '@/components/admin/UserSelectDropdown';
import AdminModalShell from './AdminModalShell';
import {
  AdminBooster,
  GAME_OPTIONS,
  formatVnd,
  getAuthHeaders,
  getGameShortLabel,
  getRankOptionsForGame,
  isSafeImageSrc,
} from '../types';

interface ActiveBoostersTabProps {
  refreshNonce: number;
  onCountsChange?: (counts: { pendingApps?: number; activeBoosters?: number }) => void;
}

const PAGE_LIMIT = 12;

export default function ActiveBoostersTab({
  refreshNonce,
  onCountsChange,
}: ActiveBoostersTabProps) {
  const [boosters, setBoosters] = useState<AdminBooster[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'rating' | 'orders' | 'oldest'>('newest');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBooster, setEditingBooster] = useState<AdminBooster | null>(null);
  const [demotingBooster, setDemotingBooster] = useState<AdminBooster | null>(null);
  const [demoteReason, setDemoteReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Create form state
  const [createMode, setCreateMode] = useState<'promote' | 'new'>('promote');
  const [selectedPromoteUser, setSelectedPromoteUser] = useState<AdminUserItem | null>(null);
  const [promoteUserId, setPromoteUserId] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newGameCode, setNewGameCode] = useState('LOL');
  const [newRank, setNewRank] = useState('CHALLENGER');

  // Edit form state
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editRating, setEditRating] = useState('5.0');
  const [editCompletedOrders, setEditCompletedOrders] = useState('0');
  const [editIsBanned, setEditIsBanned] = useState(false);
  const [editIsTestAccount, setEditIsTestAccount] = useState(false);

  // Debounce search & reset to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const requestSeqRef = useRef(0);

  const loadBoosters = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tab: 'list',
        page: String(page),
        limit: String(PAGE_LIMIT),
        sort: sortBy,
      });
      if (debouncedSearch) {
        params.set('search', debouncedSearch);
      }

      const res = await fetch(`/api/admin/boosters?${params.toString()}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Lỗi tải danh sách Booster');
      }
      const data = await res.json();
      if (seq !== requestSeqRef.current) return;
      const list: AdminBooster[] = Array.isArray(data.boosters) ? data.boosters : [];
      const total = typeof data.total === 'number' ? data.total : list.length;
      setBoosters(list);
      setTotalCount(total);
      setTotalPages(Math.max(1, data.totalPages || Math.ceil(total / PAGE_LIMIT) || 1));

      if (!debouncedSearch) {
        onCountsChange?.({ activeBoosters: total });
      }
    } catch (err: any) {
      if (seq !== requestSeqRef.current) return;
      toast.error(err?.message || 'Lỗi tải danh sách Booster');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [page, debouncedSearch, sortBy, onCountsChange]);

  useEffect(() => {
    loadBoosters();
  }, [loadBoosters, refreshNonce]);

  const resetCreateForm = () => {
    setSelectedPromoteUser(null);
    setPromoteUserId('');
    setNewUsername('');
    setNewEmail('');
    setNewPassword('');
    setNewDisplayName('');
    setNewBio('');
    setNewGameCode('LOL');
    setNewRank('CHALLENGER');
  };

  const handleOpenEdit = (b: AdminBooster) => {
    setEditingBooster(b);
    setEditDisplayName(b.boosterProfile?.displayName || b.profile?.full_name || b.username);
    setEditBio(b.boosterProfile?.bio || '');
    setEditRating(String(b.boosterProfile?.rating ?? b.booster_info?.rating ?? 5.0));
    setEditCompletedOrders(
      String(b.boosterProfile?.completedOrders ?? b.booster_info?.completed_orders ?? 0),
    );
    setEditIsBanned(Boolean(b.isBanned));
    setEditIsTestAccount(Boolean(b.isTestAccount));
  };

  const handleSaveEdit = async () => {
    if (!editingBooster) return;
    const parsedRating = Number.parseFloat(editRating);
    if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      toast.error('Điểm đánh giá sao phải nằm trong khoảng 1.0 đến 5.0');
      return;
    }
    const parsedOrders = Number.parseInt(editCompletedOrders, 10);
    if (!Number.isFinite(parsedOrders) || parsedOrders < 0) {
      toast.error('Số đơn hoàn thành phải là số nguyên không âm');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/boosters/${editingBooster._id}/profile`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          displayName: editDisplayName.trim(),
          bio: editBio.trim(),
          rating: Number(parsedRating.toFixed(1)),
          completedOrders: parsedOrders,
          isBanned: editIsBanned,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lỗi khi cập nhật hồ sơ');
      }

      if (editIsTestAccount !== Boolean(editingBooster.isTestAccount)) {
        const testRes = await fetch(`/api/admin/users/${editingBooster._id}/test-account`, {
          method: 'PATCH',
          headers: getAuthHeaders(),
          credentials: 'include',
          body: JSON.stringify({ isTestAccount: editIsTestAccount }),
        });
        const testData = await testRes.json().catch(() => ({}));
        if (!testRes.ok || !testData.success) {
          throw new Error(testData.message || 'Đã lưu hồ sơ nhưng lỗi cập nhật cờ Sandbox Test');
        }
      }

      toast.success('Cập nhật hồ sơ Booster thành công!');
      setEditingBooster(null);
      await loadBoosters();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi kết nối máy chủ');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateBooster = async () => {
    if (createMode === 'promote') {
      if (!promoteUserId) {
        toast.error('Vui lòng chọn người dùng từ danh sách để thăng cấp');
        return;
      }
    } else {
      if (!newUsername.trim() || !newEmail.trim() || !newPassword) {
        toast.error('Vui lòng nhập đầy đủ Tên đăng nhập, Email và Mật khẩu');
        return;
      }
      if (newPassword.length < 6) {
        toast.error('Mật khẩu phải có ít nhất 6 ký tự');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload =
        createMode === 'promote'
          ? {
              userId: promoteUserId.trim(),
              displayName: newDisplayName.trim(),
              bio: newBio.trim(),
              gameCode: newGameCode,
              ranks: [newRank],
            }
          : {
              username: newUsername.trim(),
              email: newEmail.trim(),
              password: newPassword,
              displayName: newDisplayName.trim() || newUsername.trim(),
              bio: newBio.trim(),
              gameCode: newGameCode,
              ranks: [newRank],
            };

      const res = await fetch('/api/admin/boosters/create', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lỗi thao tác tạo Booster');
      }

      toast.success(
        createMode === 'promote'
          ? 'Đã thăng cấp Booster thành công!'
          : 'Đã tạo tài khoản Booster mới!',
      );
      setShowCreateModal(false);
      resetCreateForm();
      await loadBoosters();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi kết nối máy chủ');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoteConfirm = async () => {
    if (!demotingBooster) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/boosters/demote', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          userId: demotingBooster._id,
          reason: demoteReason.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lỗi khi hủy tư cách Booster');
      }
      toast.success(`Đã hủy tư cách Booster của ${demotingBooster.username}`);
      setDemotingBooster(null);
      setDemoteReason('');
      await loadBoosters();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi thực hiện thao tác');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderBoosterGames = (booster: AdminBooster) => {
    const games = booster.boosterProfile?.games || [];
    if (games.length > 0) {
      const visible = games.slice(0, 3);
      const hiddenCount = games.length - visible.length;
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          {visible.map((g, idx) => {
            const topRank = g.ranks?.[0];
            return (
              <span
                key={`${g.gameCode}-${idx}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/25 whitespace-nowrap"
              >
                <Gamepad2 className="w-3 h-3 text-blue-400 shrink-0" />
                <span>{getGameShortLabel(g.gameCode)}</span>
                {topRank && (
                  <span className="text-zinc-300 font-medium border-l border-blue-500/30 pl-1.5 ml-0.5">
                    {topRank}
                  </span>
                )}
              </span>
            );
          })}
          {hiddenCount > 0 && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700 whitespace-nowrap">
              +{hiddenCount} game
            </span>
          )}
        </div>
      );
    }

    const legacyRanks = booster.booster_info?.ranks || [];
    if (legacyRanks.length > 0) {
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          {legacyRanks.slice(0, 2).map((r, i) => (
            <span
              key={i}
              className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-800 text-zinc-300 border border-zinc-700 whitespace-nowrap"
            >
              {r}
            </span>
          ))}
        </div>
      );
    }

    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-900 text-zinc-500 border border-zinc-800 whitespace-nowrap">
        Chưa cấu hình game
      </span>
    );
  };

  const renderStatusBadges = (booster: AdminBooster) => (
    <div className="flex flex-wrap items-center gap-1.5">
      {booster.isBanned ? (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30 whitespace-nowrap">
          <Ban className="w-3 h-3 shrink-0" /> Tạm khóa
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
          <ShieldCheck className="w-3 h-3 shrink-0" /> Hoạt động
        </span>
      )}
      {booster.isTestAccount && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-violet-500/20 text-violet-300 border border-violet-500/35 whitespace-nowrap">
          <FlaskConical className="w-3 h-3 shrink-0" /> TEST
        </span>
      )}
    </div>
  );

  const rangeStart = totalCount === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const rangeEnd = Math.min(page * PAGE_LIMIT, totalCount);

  return (
    <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
      {/* Toolbar: Search + Sort + Create CTA */}
      <div className="bg-zinc-900/50 border border-zinc-800/90 rounded-2xl p-3 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5 sm:gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 w-4 h-4 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm booster theo username, email, SĐT..."
            className="w-full min-h-[42px] bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-9 py-2 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <div className="relative flex items-center">
            <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as 'newest' | 'rating' | 'orders' | 'oldest');
                setPage(1);
              }}
              aria-label="Sắp xếp danh sách Booster"
              className="w-full sm:w-auto min-h-[42px] bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-8 py-2 text-base sm:text-xs font-semibold text-zinc-200 focus:border-blue-500 outline-none cursor-pointer"
            >
              <option value="newest">Mới nhất</option>
              <option value="orders">Nhiều đơn nhất</option>
              <option value="rating">Đánh giá cao nhất</option>
              <option value="oldest">Tham gia lâu nhất</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="min-h-[42px] flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-blue-600/20 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Thêm Booster</span>
          </button>
        </div>
      </div>

      {/* Main Content Container */}
      {loading ? (
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
          <BarLoader className="py-12" label="Đang tải danh sách Booster..." />
        </div>
      ) : boosters.length === 0 ? (
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl py-14 px-4 text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-zinc-800/80 text-zinc-400 flex items-center justify-center mx-auto">
            <UserIcon className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-zinc-300">Không tìm thấy Booster nào phù hợp</p>
          <p className="text-xs text-zinc-500">
            Thử kiểm tra lại từ khóa tìm kiếm hoặc thêm Booster mới.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Desktop Table (xl+: 1280px+ MacBook & PC -> fits ~960px+ cleanly without crowding) */}
          <div className="hidden xl:block bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto custom-dark-scrollbar">
              <table className="w-full text-sm text-left">
                <thead className="bg-zinc-950/90 text-zinc-400 uppercase text-[11px] font-bold tracking-wider border-b border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5">Booster / Hồ sơ</th>
                    <th className="px-4 py-3.5">Tựa game &amp; Rank</th>
                    <th className="px-4 py-3.5">Hiệu suất</th>
                    <th className="px-4 py-3.5 text-right">Số dư ví</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {boosters.map((booster) => {
                    const dispName =
                      booster.boosterProfile?.displayName ||
                      booster.profile?.full_name ||
                      booster.username;
                    const ratingVal =
                      booster.boosterProfile?.rating ?? booster.booster_info?.rating ?? 5.0;
                    const ordersVal =
                      booster.boosterProfile?.completedOrders ??
                      booster.booster_info?.completed_orders ??
                      0;

                    return (
                      <tr key={booster._id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="px-4 py-3.5 max-w-[270px]">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden relative shrink-0 border border-zinc-700">
                              {isSafeImageSrc(booster.profile?.avatar) ? (
                                <Image
                                  src={booster.profile!.avatar!}
                                  alt={booster.username}
                                  fill
                                  sizes="40px"
                                  className="object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-400">
                                  <UserIcon className="w-4 h-4" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <a
                                href={`/b/${booster.username}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group font-bold text-white hover:text-cyan-400 transition-colors inline-flex items-center gap-1.5 max-w-full"
                                title={`Mở hồ sơ công khai /b/${booster.username}`}
                              >
                                <span className="truncate">{dispName}</span>
                                <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-cyan-400 shrink-0" />
                              </a>
                              <div className="text-xs text-zinc-400 truncate">
                                {dispName !== booster.username && (
                                  <span className="font-mono text-zinc-500 mr-1.5">
                                    @{booster.username}
                                  </span>
                                )}
                                <span>{booster.email}</span>
                              </div>
                              {booster.boosterProfile?.bio && (
                                <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-1 italic">
                                  &ldquo;{booster.boosterProfile.bio}&rdquo;
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 max-w-[230px]">
                          {renderBoosterGames(booster)}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-current shrink-0" />
                              <span>{Number(ratingVal).toFixed(1)} / 5.0</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-zinc-400 text-xs tabular-nums">
                              <Trophy className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span>{ordersVal} đơn xong</span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-400 whitespace-nowrap tabular-nums">
                          {formatVnd(booster.wallet_balance)}
                        </td>

                        <td className="px-4 py-3.5">{renderStatusBadges(booster)}</td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(booster)}
                              className="w-9 h-9 rounded-xl bg-zinc-800/90 hover:bg-blue-600/20 text-zinc-300 hover:text-blue-400 border border-zinc-700 hover:border-blue-500/40 flex items-center justify-center transition-colors cursor-pointer"
                              title="Chỉnh sửa hồ sơ Booster"
                              aria-label={`Chỉnh sửa ${dispName}`}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDemotingBooster(booster);
                                setDemoteReason('');
                              }}
                              className="w-9 h-9 rounded-xl bg-zinc-800/90 hover:bg-rose-500/20 text-zinc-300 hover:text-rose-400 border border-zinc-700 hover:border-rose-500/40 flex items-center justify-center transition-colors cursor-pointer"
                              title="Hủy tư cách Booster"
                              aria-label={`Hủy tư cách Booster ${dispName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / Tablet / Small Laptop Card Grid (< xl) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 xl:hidden">
            {boosters.map((booster) => {
              const dispName =
                booster.boosterProfile?.displayName ||
                booster.profile?.full_name ||
                booster.username;
              const ratingVal =
                booster.boosterProfile?.rating ?? booster.booster_info?.rating ?? 5.0;
              const ordersVal =
                booster.boosterProfile?.completedOrders ??
                booster.booster_info?.completed_orders ??
                0;

              return (
                <div
                  key={booster._id}
                  className="bg-zinc-900/65 border border-zinc-800/90 hover:border-zinc-700 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-3">
                    {/* Card Header: Avatar + Identity + Status */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-11 h-11 rounded-full bg-zinc-800 overflow-hidden relative shrink-0 border border-zinc-700">
                          {isSafeImageSrc(booster.profile?.avatar) ? (
                            <Image
                              src={booster.profile!.avatar!}
                              alt={booster.username}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-400">
                              <UserIcon className="w-5 h-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <a
                            href={`/b/${booster.username}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-extrabold text-white hover:text-cyan-400 text-sm inline-flex items-center gap-1 max-w-full transition-colors"
                          >
                            <span className="truncate">{dispName}</span>
                            <ExternalLink className="w-3 h-3 text-zinc-500 shrink-0" />
                          </a>
                          <div className="text-[11px] text-zinc-400 truncate">
                            {dispName !== booster.username && (
                              <span className="font-mono text-zinc-500 mr-1">
                                @{booster.username}
                              </span>
                            )}
                            <span>{booster.email}</span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">{renderStatusBadges(booster)}</div>
                    </div>

                    {/* Multi-Game Pills */}
                    <div>{renderBoosterGames(booster)}</div>

                    {/* Metrics: 2-col Rating & Orders + Full-width Unclipped Wallet Balance */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-zinc-950/90 px-3 py-2 rounded-xl border border-zinc-800/90 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-zinc-500 font-semibold">Đánh giá</span>
                          <span className="font-bold text-amber-400 text-xs inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                            <Star className="w-3 h-3 fill-current shrink-0" />
                            {Number(ratingVal).toFixed(1)}
                          </span>
                        </div>
                        <div className="bg-zinc-950/90 px-3 py-2 rounded-xl border border-zinc-800/90 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-zinc-500 font-semibold">Hoàn thành</span>
                          <span className="font-bold text-zinc-200 text-xs tabular-nums whitespace-nowrap">
                            {ordersVal} đơn
                          </span>
                        </div>
                      </div>
                      <div className="bg-zinc-950/90 px-3 py-2 rounded-xl border border-zinc-800/90 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-zinc-500 font-semibold">Số dư ví</span>
                        <span className="font-mono font-bold text-emerald-400 text-xs tabular-nums whitespace-nowrap">
                          {formatVnd(booster.wallet_balance)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(booster)}
                      className="min-h-[40px] px-3 rounded-xl bg-zinc-800 hover:bg-blue-600/20 text-zinc-200 hover:text-blue-300 border border-zinc-700 hover:border-blue-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Edit className="w-3.5 h-3.5 shrink-0" />
                      <span>Chỉnh sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDemotingBooster(booster);
                        setDemoteReason('');
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Hủy quyền</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Bar */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-400 font-medium tabular-nums">
              Hiển thị <strong className="text-zinc-200">{rangeStart}–{rangeEnd}</strong> trên{' '}
              <strong className="text-zinc-200">{totalCount}</strong> Booster
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500 font-mono whitespace-nowrap">
                Trang {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                aria-label="Trang trước"
                className="w-10 h-10 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-200 border border-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                aria-label="Trang sau"
                className="w-10 h-10 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-200 border border-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: THÊM BOOSTER MỚI */}
      <AdminModalShell
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
        }}
        busy={isSubmitting}
        size="lg"
        title="Thêm Booster mới"
        subtitle="Thăng cấp tài khoản có sẵn hoặc khởi tạo tài khoản Booster trực tiếp"
        icon={
          <div className="w-10 h-10 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center">
            <UserPlus className="w-5 h-5" />
          </div>
        }
        footer={
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowCreateModal(false)}
              className="min-h-[42px] px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleCreateBooster}
              className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{createMode === 'promote' ? 'Thăng cấp thành Booster' : 'Tạo tài khoản Booster'}</span>
            </button>
          </div>
        }
      >
        {/* Mode Selector */}
        <div className="grid grid-cols-2 p-1 bg-zinc-900 rounded-xl border border-zinc-800 text-xs sm:text-sm">
          <button
            type="button"
            onClick={() => setCreateMode('promote')}
            className={`min-h-[40px] px-2 rounded-lg font-bold transition-all cursor-pointer ${
              createMode === 'promote'
                ? 'bg-zinc-800 text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Thăng cấp User có sẵn
          </button>
          <button
            type="button"
            onClick={() => setCreateMode('new')}
            className={`min-h-[40px] px-2 rounded-lg font-bold transition-all cursor-pointer ${
              createMode === 'new'
                ? 'bg-zinc-800 text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Tạo tài khoản mới
          </button>
        </div>

        <div className="space-y-4">
          {createMode === 'promote' ? (
            <div>
              <label className="block text-zinc-400 text-xs font-bold mb-1.5 uppercase tracking-wide">
                Chọn người dùng từ hệ thống *
              </label>
              <UserSelectDropdown
                selectedUser={selectedPromoteUser}
                onSelect={(u) => {
                  setSelectedPromoteUser(u);
                  if (u) {
                    setPromoteUserId(u._id);
                    if (!newDisplayName) {
                      setNewDisplayName(u.profile?.full_name || u.username);
                    }
                  } else {
                    setPromoteUserId('');
                  }
                }}
                excludeRoles={['BOOSTER']}
                placeholder="Tìm theo tên đăng nhập hoặc email..."
              />
              <p className="text-[11px] text-zinc-500 mt-1.5">
                Thăng cấp trực tiếp tài khoản khách hàng sang Booster mà không cần nhập ID thủ công.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                    Tên đăng nhập *
                  </label>
                  <input
                    type="text"
                    placeholder="booster_pro"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                    Mật khẩu *
                  </label>
                  <input
                    type="password"
                    placeholder="Tối thiểu 6 ký tự"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                  Địa chỉ Email *
                </label>
                <input
                  type="email"
                  placeholder="booster@leorankgg.vn"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
              Tên hiển thị (Display Name)
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Faker LeoRank"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                Tựa game chính
              </label>
              <select
                value={newGameCode}
                onChange={(e) => {
                  const code = e.target.value;
                  setNewGameCode(code);
                  const firstRank = getRankOptionsForGame(code)[0]?.value || 'CHALLENGER';
                  setNewRank(firstRank);
                }}
                className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-sm text-zinc-100 focus:border-blue-500 outline-none"
              >
                {GAME_OPTIONS.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.fullLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                Rank cao nhất
              </label>
              <select
                value={newRank}
                onChange={(e) => setNewRank(e.target.value)}
                className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-sm text-zinc-100 focus:border-blue-500 outline-none"
              >
                {getRankOptionsForGame(newGameCode).map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
              Mô tả / Tiểu sử ngắn
            </label>
            <textarea
              rows={2}
              placeholder="Top 1 Thách Đấu nhiều mùa, chuyên cày siêu tốc tỉ lệ thắng >85%..."
              value={newBio}
              onChange={(e) => setNewBio(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>
      </AdminModalShell>

      {/* MODAL 2: CHỈNH SỬA HỒ SƠ BOOSTER */}
      <AdminModalShell
        isOpen={Boolean(editingBooster)}
        onClose={() => setEditingBooster(null)}
        busy={isSubmitting}
        size="lg"
        title="Chỉnh sửa hồ sơ Booster"
        subtitle={
          editingBooster ? `@${editingBooster.username} · ${editingBooster.email}` : undefined
        }
        icon={
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
            <Edit className="w-5 h-5" />
          </div>
        }
        footer={
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setEditingBooster(null)}
              className="min-h-[42px] px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSaveEdit}
              className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Lưu thay đổi</span>
            </button>
          </div>
        }
      >
        {editingBooster && (
          <div className="space-y-4">
            <div>
              <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                Tên hiển thị công khai (Display Name)
              </label>
              <input
                type="text"
                value={editDisplayName}
                onChange={(e) => setEditDisplayName(e.target.value)}
                className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-sm text-zinc-100 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                Tiểu sử / Bio
              </label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-zinc-100 focus:border-blue-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                  Đánh giá sao (1.0 – 5.0)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  inputMode="decimal"
                  value={editRating}
                  onChange={(e) => setEditRating(e.target.value)}
                  className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-sm text-zinc-100 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase tracking-wide">
                  Số đơn hoàn thành
                </label>
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={editCompletedOrders}
                  onChange={(e) => setEditCompletedOrders(e.target.value)}
                  className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-sm text-zinc-100 focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                role="switch"
                aria-checked={editIsBanned}
                onClick={() => setEditIsBanned((prev) => !prev)}
                className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  editIsBanned
                    ? 'bg-rose-500/10 border-rose-500/40'
                    : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Ban
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      editIsBanned ? 'text-rose-400' : 'text-zinc-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-zinc-100">
                      Tạm khóa tài khoản Booster
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Ngừng cho phép nhận đơn mới cho tới khi Admin mở lại.
                    </div>
                  </div>
                </div>
                <span
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                    editIsBanned ? 'bg-rose-600 justify-end' : 'bg-zinc-700 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={editIsTestAccount}
                onClick={() => setEditIsTestAccount((prev) => !prev)}
                className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  editIsTestAccount
                    ? 'bg-violet-500/15 border-violet-500/40'
                    : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <FlaskConical
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      editIsTestAccount ? 'text-violet-400' : 'text-zinc-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-violet-100">
                      Tài khoản Test (Sandbox)
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Cách ly khỏi Sổ cái doanh thu, Auto-Dispatch &amp; danh sách Booster công khai.
                    </div>
                  </div>
                </div>
                <span
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                    editIsTestAccount ? 'bg-violet-600 justify-end' : 'bg-zinc-700 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </span>
              </button>
            </div>
          </div>
        )}
      </AdminModalShell>

      {/* MODAL 3: XÁC NHẬN HỦY TƯ CÁCH BOOSTER (DEMOTE) */}
      <AdminModalShell
        isOpen={Boolean(demotingBooster)}
        onClose={() => setDemotingBooster(null)}
        busy={isSubmitting}
        size="md"
        title="Hủy tư cách Booster"
        subtitle={demotingBooster ? `@${demotingBooster.username}` : undefined}
        icon={
          <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        }
        footer={
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setDemotingBooster(null)}
              className="min-h-[42px] px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              Bỏ qua
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleDemoteConfirm}
              className="min-h-[42px] px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-600/25 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Xác nhận hủy tư cách</span>
            </button>
          </div>
        }
      >
        {demotingBooster && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs sm:text-sm text-zinc-200 leading-relaxed">
              Bạn có chắc chắn muốn hủy tư cách Booster của{' '}
              <strong className="text-white">{demotingBooster.username}</strong>? Tài khoản sẽ được
              chuyển về vai trò <strong className="text-rose-300">Khách hàng (CUSTOMER)</strong> và
              ngừng nhận đơn mới.
            </div>
            <div>
              <label
                htmlFor="demote-reason-input"
                className="block text-zinc-400 text-xs font-bold mb-1.5 uppercase tracking-wide"
              >
                Lý do hủy (ghi vào lịch sử hệ thống)
              </label>
              <input
                id="demote-reason-input"
                type="text"
                placeholder="Ví dụ: Vi phạm quy tắc ứng xử / Không hoạt động..."
                value={demoteReason}
                onChange={(e) => setDemoteReason(e.target.value)}
                className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-rose-500 outline-none"
              />
            </div>
          </div>
        )}
      </AdminModalShell>
    </div>
  );
}
