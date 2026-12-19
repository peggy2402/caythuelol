'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Play, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { getOrderStatusInfo, formatCoachingTypeVi } from '@/lib/orderStatus';
import { formatRankDisplayVi } from '@/lib/riotRanks';
import { getGameMeta, formatServiceName } from './orderHelpers';

interface StatusConfirmModalProps {
  statusModal: {
    isOpen: boolean;
    targetStatus: string;
    loading: boolean;
  };
  setStatusModal: React.Dispatch<
    React.SetStateAction<{
      isOpen: boolean;
      targetStatus: string;
      loading: boolean;
    }>
  >;
  order: any;
  onConfirm: () => void;
}

export default function StatusConfirmModal({
  statusModal,
  setStatusModal,
  order,
  onConfirm,
}: StatusConfirmModalProps) {
  return (
    <Dialog
      open={statusModal.isOpen}
      onOpenChange={(open) => {
        if (!statusModal.loading) {
          setStatusModal((prev) => ({ ...prev, isOpen: open }));
        }
      }}
    >
      <DialogContent className="sm:max-w-[420px] max-h-[90dvh] overflow-y-auto custom-dark-scrollbar bg-[#0c101a] border border-zinc-800/80 text-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-[0_25px_80px_rgba(0,0,0,0.85)] backdrop-blur-2xl space-y-3 sm:space-y-4">
        <DialogHeader className="flex flex-col items-center text-center space-y-3">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center border shadow-xl relative transition-all ${
              statusModal.targetStatus === 'IN_PROGRESS'
                ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 shadow-blue-500/20 ring-4 ring-blue-500/10'
                : statusModal.targetStatus === 'COMPLETED'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-emerald-500/20 ring-4 ring-emerald-500/10'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-amber-500/20 ring-4 ring-amber-500/10'
            }`}
          >
            {statusModal.targetStatus === 'IN_PROGRESS' ? (
              <Play className="w-8 h-8 fill-blue-400 ml-1 drop-shadow-md" />
            ) : statusModal.targetStatus === 'COMPLETED' ? (
              <CheckCircle2 className="w-8 h-8" />
            ) : (
              <AlertCircle className="w-8 h-8" />
            )}
          </div>

          <DialogTitle className="text-lg sm:text-xl font-black text-white tracking-tight">
            {statusModal.targetStatus === 'IN_PROGRESS'
              ? order?.serviceType === 'COACHING' || order?.details?.is_coaching
                ? 'Xác nhận Bắt đầu buổi Coaching'
                : 'Xác nhận Bắt đầu cày'
              : statusModal.targetStatus === 'COMPLETED'
              ? order?.serviceType === 'COACHING' || order?.details?.is_coaching
                ? 'Xác nhận Hoàn thành buổi Coaching'
                : 'Xác nhận Báo cáo hoàn thành'
              : 'Xác nhận thay đổi trạng thái'}
          </DialogTitle>

          <DialogDescription className="text-xs text-zinc-400 leading-relaxed max-w-[340px] text-center">
            {statusModal.targetStatus === 'IN_PROGRESS' || statusModal.targetStatus === 'IN_PROCESS'
              ? order?.serviceType === 'COACHING' || order?.details?.is_coaching
                ? 'Trạng thái đơn sẽ chuyển sang "Đang Coaching...". Học viên sẽ nhận thông báo vào phòng Voice Discord ngay lập tức.'
                : 'Sau khi bắt đầu cày, trạng thái đơn sẽ chuyển sang "Đang cày...". Khách hàng sẽ nhận được thông báo để theo dõi tiến độ.'
              : statusModal.targetStatus === 'COMPLETED'
              ? order?.serviceType === 'COACHING' || order?.details?.is_coaching
                ? 'Bạn xác nhận đã hoàn tất đủ thời lượng Coaching. Phòng Voice Discord sẽ tự động đóng sau khi lưu toàn bộ lịch sử chấm công.'
                : 'Bạn xác nhận đã đạt mục tiêu đơn hàng. Đơn sẽ chuyển sang trạng thái "Hoàn thành" để tiến hành nghiệm thu và quyết toán.'
              : `Bạn có chắc chắn muốn chuyển trạng thái đơn hàng sang "${
                  getOrderStatusInfo(statusModal.targetStatus, undefined, order?.serviceType).label
                }"?`}
          </DialogDescription>
        </DialogHeader>

        {/* Chi tiết đơn tóm tắt */}
        {order && (
          <div className="bg-zinc-950/80 border border-zinc-800/90 rounded-2xl p-3.5 sm:p-4 space-y-2.5 my-1 text-xs shadow-inner">
            <div className="flex items-center justify-between gap-2 text-zinc-300">
              <span className="text-zinc-400 whitespace-nowrap shrink-0">Mã đơn hàng:</span>
              <span className="font-mono font-extrabold text-white bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                #{order.orderCode || order._id?.slice(-6).toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-zinc-300">
              <span className="text-zinc-400 whitespace-nowrap shrink-0">Dịch vụ:</span>
              <span className="font-bold text-blue-400 text-right truncate min-w-0">
                <span className="sm:hidden">
                  {getGameMeta(order.snapshot?.gameCode || order.details?.game || 'LOL').shortName ||
                    getGameMeta(order.snapshot?.gameCode || order.details?.game || 'LOL').name}
                </span>
                <span className="hidden sm:inline">
                  {getGameMeta(order.snapshot?.gameCode || order.details?.game || 'LOL').name}
                </span>{' '}
                • {formatServiceName(order.serviceType || order.snapshot?.serviceSlug, order.details)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-zinc-300">
              <span className="text-zinc-400 whitespace-nowrap shrink-0">Mục tiêu:</span>
              <span className="font-bold text-white text-right">
                {(() => {
                  if (order.serviceType === 'COACHING' || order.details?.is_coaching) {
                    const modeLabel = formatCoachingTypeVi(
                      order.details?.coaching_type,
                      order.details?.coaching_type_label
                    );
                    return `${modeLabel} • ${order.details?.hours || 1} ${order.details?.unit || 'Giờ'}`;
                  }
                  if (order.serviceType === 'MATCHES' || order.details?.is_matches) {
                    const count =
                      order.details?.match_count ||
                      order.details?.matches ||
                      order.details?.steps_count ||
                      order.details?.num_games ||
                      1;
                    const queue = order.details?.queue_type === 'FLEX' ? 'Linh hoạt' : 'Đơn / Đôi';
                    return `Cày ${count} trận (${queue})`;
                  }
                  if (order.serviceType === 'PLACEMENTS' || order.details?.is_placements) {
                    const count =
                      order.details?.placement_matches ||
                      order.details?.matches ||
                      order.details?.steps_count ||
                      5;
                    return `${count} trận phân hạng`;
                  }
                  if (order.serviceType === 'NET_WINS') {
                    if (order.details?.is_odd_star && order.details?.current_rank && order.details?.desired_rank) {
                      return `${order.details.current_rank} ➜ ${order.details.desired_rank}`;
                    }
                    if (order.details?.is_point_boost || order.details?.calc_mode === 'BY_LP' || order.details?.segment) {
                      const unit = order.details?.unit || 'LP';
                      const start = order.details?.start_lp ?? order.details?.current_points ?? 0;
                      const target = order.details?.target_lp ?? order.details?.desired_points ?? 0;
                      return `${start} ${unit} ➜ ${target} ${unit}`;
                    }
                    return order.details?.num_games
                      ? `+${order.details.num_games} Trận thắng`
                      : `${order.details?.target_lp || 0} LP`;
                  }
                  const curr = order.details?.current_rank
                    ? formatRankDisplayVi(order.details.current_rank)
                    : order.details?.current_level;
                  const des = order.details?.desired_rank
                    ? formatRankDisplayVi(order.details?.desired_rank)
                    : order.details?.desired_level;
                  if (curr && des) return `${curr} ➜ ${des}`;
                  return curr || des || 'Theo yêu cầu';
                })()}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-300 pt-2 border-t border-zinc-800/80">
              <span className="text-zinc-400">Trạng thái mới:</span>
              <span
                className={`inline-flex items-center gap-1.5 font-bold px-2.5 py-0.5 rounded-full text-[11px] border ${
                  statusModal.targetStatus === 'IN_PROGRESS'
                    ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                    : statusModal.targetStatus === 'COMPLETED'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    statusModal.targetStatus === 'IN_PROGRESS'
                      ? 'bg-blue-400 animate-pulse'
                      : 'bg-emerald-400'
                  }`}
                />
                {getOrderStatusInfo(statusModal.targetStatus, undefined, order?.serviceType).label}
              </span>
            </div>
          </div>
        )}

        {/* Cảnh báo nếu Coach bấm Bắt đầu buổi Coaching sau giờ hẹn ban đầu > 2 tiếng (Học bù) */}
        {order &&
          statusModal.targetStatus === 'IN_PROGRESS' &&
          (order.serviceType === 'COACHING' || order.details?.is_coaching) &&
          (() => {
            const rawStart = order.details?.scheduled_start_at;
            if (!rawStart) return null;
            const startMs = new Date(rawStart).getTime();
            if (Number.isNaN(startMs) || Date.now() - startMs <= 2 * 60 * 60 * 1000) return null;
            return (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[11px] text-amber-200 leading-relaxed flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-amber-300">Bắt đầu học bù (đã quá giờ hẹn &gt; 2 giờ):</strong> Khi xác nhận, hệ thống sẽ lập tức bắn <strong>Chuông báo App + Discord DM</strong> mời Học viên vào phòng Voice. Nếu 2 bên chưa chốt giờ học bù, hãy dùng <strong>Đề xuất đổi lịch</strong> trước để tránh hiểu nhầm.
                </span>
              </div>
            );
          })()}

        {/* Cảnh báo nếu Coach bấm Hoàn thành sớm khi thời lượng 2 bên học chung < 80% */}
        {order &&
          statusModal.targetStatus === 'COMPLETED' &&
          (order.serviceType === 'COACHING' || order.details?.is_coaching) &&
          (() => {
            const va = order.details?.voice_attendance || {};
            const bookedSec = Math.max(1, Number(order.details?.hours || 1)) * 3600;
            const liveExtra = va.overlapStartedAt
              ? Math.max(0, Math.floor((Date.now() - new Date(va.overlapStartedAt).getTime()) / 1000))
              : 0;
            const totalOverlap = Number(va.overlapSeconds || 0) + liveExtra;
            const pct = Math.min(100, Math.round((totalOverlap / bookedSec) * 100));
            if (pct >= 80 || order.details?.eligible_auto_complete) return null;
            return (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[11px] text-amber-200 leading-relaxed flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-amber-300">Lưu ý kết thúc sớm ({pct}% thời lượng):</strong> Thời lượng 2 bên ngồi chung phòng Voice chưa đạt 80% gói đã đặt. Chỉ bấm xác nhận nếu Học viên đã đồng ý kết thúc sớm — nếu chưa, Học viên có thể khiếu nại hoàn tiền trong 24h Escrow.
                </span>
              </div>
            );
          })()}

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-zinc-800/80 w-full">
          <button
            type="button"
            disabled={statusModal.loading}
            onClick={() => setStatusModal((prev) => ({ ...prev, isOpen: false }))}
            className="w-full py-2.5 sm:py-3 rounded-xl text-xs font-bold text-zinc-300 hover:text-white bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center active:scale-95"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={statusModal.loading}
            onClick={onConfirm}
            className={`w-full py-2.5 sm:py-3 rounded-xl text-xs font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95 ${
              statusModal.targetStatus === 'IN_PROGRESS'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-600/30 ring-1 ring-blue-400/40'
                : statusModal.targetStatus === 'COMPLETED'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/30 ring-1 ring-emerald-400/40'
                : 'bg-blue-600 hover:bg-blue-500'
            }`}
          >
            {statusModal.loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xử lý...</span>
              </>
            ) : statusModal.targetStatus === 'IN_PROGRESS' ? (
              <>
                <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                <span>Bắt đầu ngay</span>
              </>
            ) : statusModal.targetStatus === 'COMPLETED' ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Xác nhận</span>
              </>
            ) : (
              <span>Đồng ý</span>
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
