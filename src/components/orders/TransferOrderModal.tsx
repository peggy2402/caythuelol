'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ArrowRightLeft,
  Search,
  Star,
  CheckCircle2,
  Loader2,
  Globe,
  UserCheck,
} from 'lucide-react';

interface TransferCandidate {
  _id: string;
  username: string;
  displayName: string;
  avatar?: string;
  rating: number;
  completedOrders: number;
  isReady: boolean;
  supportsGame: boolean;
  supportsService?: boolean;
}

interface TransferOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  orderCode?: string;
  orderStatus?: string;
  onSuccess: () => void;
}

export default function TransferOrderModal({
  isOpen,
  onClose,
  orderId,
  orderCode,
  orderStatus,
  onSuccess,
}: TransferOrderModalProps) {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [candidates, setCandidates] = useState<TransferCandidate[]>([]);
  const [transferMode, setTransferMode] = useState<'DIRECT' | 'PUBLIC'>('DIRECT');
  const [selectedBoosterId, setSelectedBoosterId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadError, setLoadError] = useState('');
  const [reason, setReason] = useState('');
  const [currentProgress, setCurrentProgress] = useState('');

  useEffect(() => {
    if (!isOpen || !orderId) return;
    setLoading(true);
    setLoadError('');
    setSelectedBoosterId('');
    setSearchQuery('');
    setReason('');
    setCurrentProgress('');

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    fetch(`/api/orders/${orderId}/transfer-candidates`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok || !data?.success) {
          setLoadError(data?.message || 'Không thể tải danh sách Booster phù hợp.');
          setCandidates([]);
          return;
        }
        setCandidates(Array.isArray(data.candidates) ? data.candidates : []);
      })
      .catch(() => {
        setLoadError('Lỗi kết nối khi tải danh sách Booster.');
        setCandidates([]);
      })
      .finally(() => setLoading(false));
  }, [isOpen, orderId]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter(
      (c) =>
        c.username.toLowerCase().includes(q) ||
        c.displayName.toLowerCase().includes(q),
    );
  }, [candidates, searchQuery]);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      toast.error('Vui lòng nhập lý do chuyển đơn!');
      return;
    }
    if (transferMode === 'DIRECT' && !selectedBoosterId) {
      toast.error('Vui lòng chọn Booster nhận đơn hoặc chuyển sang chế độ Đưa lên Sàn công khai!');
      return;
    }

    setSubmitting(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`/api/orders/${orderId}/handover`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          reason: reason.trim(),
          currentProgress: currentProgress.trim() || undefined,
          targetBoosterId: transferMode === 'DIRECT' ? selectedBoosterId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || data.error || 'Không thể chuyển đơn');
        return;
      }
      toast.success(data.message || 'Chuyển đơn thành công!');
      onClose();
      onSuccess();
    } catch {
      toast.error('Lỗi kết nối khi chuyển đơn');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !submitting && onClose()}>
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-lg bg-zinc-950 border border-zinc-800 text-white rounded-2xl p-0 max-h-[92dvh] flex flex-col overflow-hidden gap-0 shadow-2xl">
        <DialogHeader className="px-4 sm:px-6 pt-4 pb-3 border-b border-zinc-800/80 shrink-0 text-left">
          <div className="flex items-center gap-2.5 pr-6">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <ArrowRightLeft size={18} />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-bold text-white leading-snug">
                Chuyển Đơn {orderCode ? `#${orderCode}` : ''}
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-400">
                Chọn Booster khác tiếp nhận hoặc đưa đơn lên Sàn việc làm công khai
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto custom-dark-scrollbar px-4 sm:px-6 py-4 space-y-4">
          {/* Chế độ chuyển đơn */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTransferMode('DIRECT')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                transferMode === 'DIRECT'
                  ? 'bg-cyan-500/15 border-cyan-500 text-white'
                  : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <UserCheck size={16} className="text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">Chọn Booster</div>
                <div className="text-[10px] text-zinc-400 truncate">Chuyển đích danh</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTransferMode('PUBLIC')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                transferMode === 'PUBLIC'
                  ? 'bg-amber-500/15 border-amber-500 text-white'
                  : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <Globe size={16} className="text-amber-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">Sàn Công Khai</div>
                <div className="text-[10px] text-zinc-400 truncate">Booster khác tự nhận</div>
              </div>
            </button>
          </div>

          {/* Danh sách Booster nếu chọn DIRECT */}
          {transferMode === 'DIRECT' && (
            <div className="space-y-2.5">
              <div className="relative">
                <Search size={14} className="text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc @username Booster..."
                  className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-white outline-none focus:border-cyan-500"
                />
              </div>

              {loading ? (
                <div className="py-8 flex justify-center text-zinc-400">
                  <Loader2 size={20} className="animate-spin text-cyan-400" />
                </div>
              ) : loadError ? (
                <div className="py-5 px-3 text-center text-xs text-rose-400 border border-dashed border-rose-500/30 bg-rose-500/5 rounded-xl">
                  {loadError}
                </div>
              ) : filteredCandidates.length === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                  Không tìm thấy Booster khả dụng phù hợp.
                </div>
              ) : (
                <div className="max-h-52 overflow-y-auto custom-dark-scrollbar space-y-1.5 pr-1">
                  {filteredCandidates.map((c) => {
                    const selected = selectedBoosterId === c._id;
                    return (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => setSelectedBoosterId(c._id)}
                        className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                          selected
                            ? 'bg-cyan-500/15 border-cyan-400 text-white'
                            : 'bg-zinc-900/70 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={c.avatar || '/default-avatar.png'}
                            alt={c.displayName}
                            className="w-8 h-8 rounded-full object-cover border border-zinc-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate flex items-center gap-1.5 flex-wrap">
                              <span>{c.displayName}</span>
                              {c.supportsService ? (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[9px] font-bold">
                                  Đúng dịch vụ
                                </span>
                              ) : c.supportsGame ? (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[9px] font-bold">
                                  Đúng game
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[10.5px] text-zinc-400 flex items-center gap-2">
                              <span>@{c.username}</span>
                              <span className="inline-flex items-center gap-0.5 text-amber-300">
                                <Star size={10} className="fill-amber-300" />
                                {c.rating.toFixed(1)}
                              </span>
                              <span>{c.completedOrders} đơn</span>
                            </div>
                          </div>
                        </div>
                        {selected && <CheckCircle2 size={16} className="text-cyan-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Lý do & Tiến độ */}
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                Lý do chuyển đơn <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="VD: Trùng lịch cày, nhường cho Booster chuyên tướng này..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-amber-500 resize-y"
              />
            </div>

            {orderStatus === 'IN_PROGRESS' && (
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                  Ghi chú tiến độ hiện tại (tùy chọn)
                </label>
                <input
                  type="text"
                  value={currentProgress}
                  onChange={(e) => setCurrentProgress(e.target.value)}
                  placeholder="VD: Đã đánh lên Bạch Kim II (3 sao)"
                  className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-cyan-500"
                />
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 px-4 sm:px-6 py-3.5 border-t border-zinc-800/80 bg-zinc-950/95 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:space-x-0">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={submitting || !reason.trim() || (transferMode === 'DIRECT' && !selectedBoosterId)}
            onClick={handleSubmit}
            className="w-full sm:w-auto min-h-[42px] px-4 sm:px-5 py-2 rounded-xl text-xs font-bold text-black bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {submitting ? <Loader2 size={14} className="animate-spin shrink-0" /> : <ArrowRightLeft size={14} className="shrink-0" />}
            <span>Xác nhận chuyển đơn</span>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
