'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { AOV_TOP_BADGES } from '@/lib/aovTopBadges';
import { API_BASE_URL } from '@/lib/api';
import { toast } from 'sonner';
import { Loader2, Upload, CheckCircle2, Zap, ShieldCheck, Eye } from 'lucide-react';
import ImageLightbox from '@/components/ui/ImageLightbox';

interface EditQuoteDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  onSuccess: () => void;
}

export default function EditQuoteDetailsModal({
  isOpen,
  onClose,
  order,
  onSuccess,
}: EditQuoteDetailsModalProps) {
  const [currentRank, setCurrentRank] = useState('');
  const [currentPower, setCurrentPower] = useState('');
  const [targetBadge, setTargetBadge] = useState('top-100-thanh-pho');
  const [proofImage, setProofImage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (isOpen && order) {
      setCurrentRank(order.details?.current_rank || '');
      setCurrentPower(order.details?.current_power ? String(order.details.current_power) : '');
      setTargetBadge(order.details?.target_badge || 'top-100-thanh-pho');
      setProofImage(order.details?.proof_image || '');
    }
  }, [isOpen, order]);

  const handleUploadProof = async (file: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ảnh vượt quá 5MB, vui lòng chọn ảnh nhẹ hơn.');
      return;
    }
    setIsUploading(true);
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
        setProofImage(data.url);
        toast.success('Đã tải ảnh mới thành công!');
      } else {
        toast.error(data?.message || 'Không thể tải ảnh lên.');
      }
    } catch {
      toast.error('Lỗi kết nối khi tải ảnh lên.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    if (!currentRank.trim()) {
      toast.error('Vui lòng nhập Rank & Số sao hiện tại.');
      return;
    }
    if (!currentPower || Number(currentPower) <= 0) {
      toast.error('Vui lòng nhập Điểm lực chiến hiện tại.');
      return;
    }
    if (!proofImage) {
      toast.error('Vui lòng tải ảnh chụp màn hình Tướng trong game.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/orders/${order._id}/quote-details`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_rank: currentRank.trim(),
          current_power: Number(currentPower),
          target_badge: targetBadge,
          proof_image: proofImage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Không thể cập nhật thông số.');
      toast.success(data.message || 'Đã cập nhật lại thông số yêu cầu!');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Có lỗi xảy ra khi lưu thông số.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl p-0 overflow-hidden shadow-2xl">
        <DialogHeader className="px-5 py-4 border-b border-zinc-800/80 bg-zinc-900/50">
          <DialogTitle className="text-base font-extrabold text-white">
            Chỉnh sửa thông số yêu cầu báo giá
          </DialogTitle>
        </DialogHeader>

        <div className="p-5 space-y-4 max-h-[70dvh] overflow-y-auto custom-dark-scrollbar">
          {order?.details?.quote_revision_requested && order?.details?.quote_revision_reason && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              <div className="font-bold text-amber-400 mb-1">
                Lý do Booster @{order.details.quote_revision_by || 'Booster'} yêu cầu sửa:
              </div>
              <p className="italic">&ldquo;{order.details.quote_revision_reason}&rdquo;</p>
            </div>
          )}

          <div>
            <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
              Rank, Bậc &amp; Số sao hiện tại <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={currentRank}
              onChange={(e) => setCurrentRank(e.target.value)}
              placeholder="VD: Tinh Anh II (3 sao)"
              className="w-full min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-base sm:text-sm text-white font-semibold outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
              Điểm lực chiến hiện tại của Tướng <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Zap size={15} className="text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={currentPower}
                onChange={(e) => setCurrentPower(e.target.value.replace(/\D/g, ''))}
                placeholder="VD: 4500"
                className="w-full min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl pl-10 pr-20 py-2 text-base sm:text-sm text-white font-mono font-bold outline-none focus:border-amber-500"
              />
              <span className="text-[11px] font-bold text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                Lực chiến
              </span>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-zinc-400 block mb-2">
              Cục Top mong muốn <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AOV_TOP_BADGES.map((b) => {
                const selected = targetBadge === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    title={b.tooltip}
                    onClick={() => setTargetBadge(b.id)}
                    className={`relative p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 min-h-[86px] touch-manipulation ${
                      selected
                        ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50 text-white shadow-md shadow-amber-500/10'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-900'
                    }`}
                  >
                    {selected && (
                      <CheckCircle2
                        size={12}
                        className="text-amber-400 absolute top-1.5 right-1.5 shrink-0"
                      />
                    )}
                    <img
                      src={b.image}
                      alt={b.label}
                      className="w-9 h-9 object-contain shrink-0"
                    />
                    <span className="text-[11px] font-bold leading-tight">{b.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
              Ảnh chụp màn hình Tướng trong game <span className="text-red-500">*</span>
            </label>
            {proofImage ? (
              <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
                >
                  <img
                    src={proofImage}
                    alt="Ảnh xác minh"
                    className="w-14 h-14 rounded-lg object-cover border border-zinc-700 shrink-0"
                  />
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 group-hover:underline">
                    <Eye size={13} /> Xem ảnh hiện tại
                  </span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-xs font-bold text-white cursor-pointer shrink-0">
                  {isUploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                  <span>Đổi ảnh</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadProof(f);
                      e.currentTarget.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-zinc-700 hover:border-cyan-500 cursor-pointer text-xs font-bold text-zinc-300">
                {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                <span>Tải ảnh chụp màn hình mới</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadProof(f);
                    e.currentTarget.value = '';
                  }}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300 flex items-center gap-2">
            <ShieldCheck size={15} className="shrink-0 text-blue-400" />
            <span>Sau khi lưu, thông số mới sẽ được đồng bộ ngay lên Sàn làm việc để Booster kiểm tra &amp; báo giá.</span>
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 px-5 py-3.5 border-t border-zinc-800/80 bg-zinc-900/50 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:space-x-0">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isSaving || isUploading}
            onClick={handleSave}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
            <span>Lưu thông số</span>
          </button>
        </DialogFooter>
      </DialogContent>

      <ImageLightbox
        isOpen={previewOpen && Boolean(proofImage)}
        src={proofImage}
        alt="Ảnh chụp màn hình Tướng trong game"
        title="Ảnh xác minh thông số Tướng & Rank"
        onClose={() => setPreviewOpen(false)}
      />
    </Dialog>
  );
}
