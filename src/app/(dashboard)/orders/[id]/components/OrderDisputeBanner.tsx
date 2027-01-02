'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  AlertTriangle,
  Clock,
  Pencil,
  XCircle,
  Play,
  CheckSquare,
  Lock,
  Star,
  CheckCircle2,
  ShieldAlert,
  KeyRound,
  RotateCcw,
  Loader2,
  X,
  MessageSquareWarning,
  Info,
  Scale,
  ArrowDown,
  CalendarClock,
  ArrowRightLeft,
} from 'lucide-react';
import { isApiVerifiedGame } from './orderHelpers';
import {
  inferDisputeOpenerRole,
  getDisputeCategoryMeta,
  isFullPaymentOrder,
} from '@/lib/disputeConstants';

interface OrderDisputeBannerProps {
  order: any;
  isCustomer: boolean;
  isBooster: boolean;
  isAdmin?: boolean;
  disputeDeadline: Date | null;
  disputeRemainingMs: number;
  formatDisputeCountdown: (ms: number) => string;
  isDisputeExpired: boolean;
  canRate: boolean;
  isRatingExpired: boolean;
  onOpenEditAccount: () => void;
  onOpenCancelModal: () => void;
  onOpenDisputeModal: () => void;
  onOpenRatingModal: () => void;
  onOpenRankMismatchModal?: () => void;
  onUpdateStatus: (targetStatus: string) => void;
  onWithdrawDispute?: () => Promise<void> | void;
  isWithdrawingDispute?: boolean;
  onJumpToAccountCard?: () => void;
  onOpenTransferModal?: () => void;
}

export default function OrderDisputeBanner({
  order,
  isCustomer,
  isBooster,
  isAdmin = false,
  disputeDeadline,
  disputeRemainingMs,
  formatDisputeCountdown,
  isDisputeExpired,
  canRate,
  isRatingExpired,
  onOpenEditAccount,
  onOpenCancelModal,
  onOpenDisputeModal,
  onOpenRatingModal,
  onOpenRankMismatchModal,
  onUpdateStatus,
  onWithdrawDispute,
  isWithdrawingDispute = false,
  onJumpToAccountCard,
  onOpenTransferModal,
}: OrderDisputeBannerProps) {
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);

  const hasRated = Boolean(
    order?.rating?.stars && typeof order.rating.stars === 'number' && order.rating.stars > 0
  );
  const disputeResolution = String(order.dispute?.resolution || '').toUpperCase();
  const disputeStatus = String(order.dispute?.status || '').toUpperCase();
  const isBoosterAlreadyReleased = Boolean(order.payment?.booster_released);
  // Chỉ coi là phán quyết cuối cùng khóa khiếu nại/đánh giá khi Admin đã duyệt PAY_BOOSTER và giải ngân thật
  const isDisputeFinalizedByAdmin =
    order.status === 'COMPLETED' &&
    (disputeResolution === 'ADMIN_PAY_BOOSTER' ||
      (!disputeResolution && disputeStatus === 'REJECTED' && isBoosterAlreadyReleased));
  const isAdminResumedInProgress =
    ['APPROVED', 'IN_PROGRESS'].includes(order.status) &&
    disputeResolution === 'ADMIN_RESUMED';

  // Đóng modal xác nhận rút khiếu nại bằng phím ESC
  useEffect(() => {
    if (!isWithdrawModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isWithdrawingDispute) setIsWithdrawModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isWithdrawModalOpen, isWithdrawingDispute]);

  const isDisputedGeneral = order.status === 'DISPUTED' && !order.mismatch_info;
  const openerRole = isDisputedGeneral ? inferDisputeOpenerRole(order) : 'CUSTOMER';
  const categoryMeta = isDisputedGeneral
    ? getDisputeCategoryMeta(order.dispute?.category, openerRole)
    : null;
  const hasPlayedAnyMatch = Array.isArray(order.match_history) && order.match_history.length > 0;
  const wasCompletedOrPaidToBooster =
    order.dispute?.previousStatus === 'COMPLETED' ||
    Boolean(order.payment?.booster_released) ||
    Boolean(order.payment?.booster_received_pending);

  const canCustomerCancelDuringDispute =
    isDisputedGeneral &&
    isCustomer &&
    openerRole === 'BOOSTER' &&
    !hasPlayedAnyMatch &&
    !wasCompletedOrPaidToBooster;

  // Admin không dùng nút "Rút khiếu nại" của Khách/Booster (Admin phân xử qua /admin/disputes)
  const canWithdraw =
    !isAdmin &&
    isDisputedGeneral &&
    Boolean(onWithdrawDispute) &&
    ((openerRole === 'BOOSTER' && isBooster) || (openerRole === 'CUSTOMER' && isCustomer));

  const isFullPay = isFullPaymentOrder(order);
  const totalAmountNum = Number(order?.pricing?.total_amount || 0);
  const depositAmountNum = Number(order?.pricing?.deposit_amount || 0);
  const isFinalPaid = Boolean(
    order?.payment?.final_paid || (totalAmountNum > 0 && depositAmountNum >= totalAmountNum)
  );
  const isAwaitingRemainingPayment =
    order?.status === 'IN_PROGRESS' &&
    !isFinalPaid &&
    Boolean(
      order?.details?.booster_completion_reported ||
        order?.pricing?.settlement_status === 'CUSTOMER_OWES'
    );

  const handleConfirmWithdraw = async () => {
    if (!onWithdrawDispute) return;
    await onWithdrawDispute();
    setIsWithdrawModalOpen(false);
  };

  return (
    <>
      {/* ================= ACTIVE DISPUTE RESOLUTION CARD (KHI ĐƠN ĐANG BỊ KHIẾU NẠI / SỰ CỐ) ================= */}
      {isDisputedGeneral && (
        <div
          className={`mt-4 p-3.5 sm:p-5 rounded-2xl border shadow-xl space-y-4 relative z-10 ${
            openerRole === 'BOOSTER'
              ? 'bg-gradient-to-br from-amber-950/35 via-zinc-950/90 to-rose-950/25 border-amber-500/35'
              : 'bg-gradient-to-br from-rose-950/35 via-zinc-950/90 to-zinc-950 border-rose-500/35'
          }`}
        >
          {/* Header: Ai báo cáo + Loại sự cố + Thời gian */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3">
            <div className="flex items-start gap-3 min-w-0 w-full sm:flex-1">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  openerRole === 'BOOSTER'
                    ? 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                    : 'bg-rose-500/15 border-rose-500/35 text-rose-400'
                }`}
              >
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm sm:text-base font-extrabold text-white">
                    {openerRole === 'BOOSTER'
                      ? 'Booster đã báo cáo sự cố đơn hàng'
                      : 'Đơn hàng đang ở trạng thái Khiếu nại'}
                  </h4>
                  {categoryMeta && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/35 whitespace-nowrap shrink-0">
                      {categoryMeta.shortLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {openerRole === 'BOOSTER'
                    ? isCustomer
                      ? 'Booster không thể tiếp tục đơn do sự cố bên dưới. Bạn có thể sửa lại tài khoản ngay hoặc hủy đơn nhận hoàn tiền.'
                      : 'Hệ thống đã thông báo cho Khách hàng và Admin. Nếu khách đã khắc phục, bạn có thể rút báo cáo để tiếp tục cày.'
                    : isCustomer
                      ? 'Khiếu nại của bạn đã được ghi nhận và chuyển lên Ban Quản Trị đối soát. Bạn cũng có thể rút khiếu nại nếu hai bên đã tự thỏa thuận.'
                      : 'Khách hàng đã mở khiếu nại đơn hàng này. Vui lòng xem chi tiết bên dưới và chờ Ban Quản Trị đối soát.'}
                </p>
              </div>
            </div>

            {order.dispute?.createdAt && (
              <span className="self-start inline-flex items-center gap-1 text-[11px] text-zinc-400 bg-zinc-900/90 px-2.5 py-1 rounded-lg border border-zinc-800 font-mono whitespace-nowrap shrink-0">
                <Clock className="w-3 h-3 text-zinc-500 shrink-0" />
                {format(new Date(order.dispute.createdAt), 'HH:mm • dd/MM/yyyy')}
              </span>
            )}
          </div>

          {/* Hộp hiển thị chi tiết nội dung người mở khiếu nại đã viết */}
          <div className="p-3 sm:p-3.5 rounded-xl bg-black/50 border border-zinc-800/90 space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <MessageSquareWarning className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>
                  {openerRole === 'BOOSTER' ? 'Nội dung Booster báo cáo:' : 'Nội dung Khách hàng khiếu nại:'}
                </span>
              </span>
              {!hasPlayedAnyMatch && (
                <span className="text-[10.5px] font-semibold text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800 whitespace-nowrap shrink-0">
                  Tiến độ: Chưa cày (0 trận)
                </span>
              )}
            </div>
            <p className="text-sm text-rose-100 leading-relaxed whitespace-pre-wrap">
              {order.dispute?.reason || 'Không có mô tả chi tiết.'}
            </p>
          </div>

          {/* Banner báo hiệu Khách hàng vừa cập nhật lại tài khoản mới */}
          {order.dispute?.customerUpdatedAccountAt && (
            <div className="p-3 sm:p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="text-emerald-300 font-bold">
                    Khách hàng vừa cập nhật lại Tài khoản / Mật khẩu mới
                  </strong>{' '}
                  lúc{' '}
                  <span className="font-mono font-bold text-white">
                    {format(new Date(order.dispute.customerUpdatedAccountAt), 'HH:mm dd/MM/yyyy')}
                  </span>
                  .{' '}
                  {isBooster
                    ? 'Vui lòng kiểm tra đăng nhập game và bấm "Rút báo cáo & Tiếp tục cày" bên dưới nếu đã đăng nhập thành công!'
                    : 'Hệ thống đã thông báo cho Booster kiểm tra tài khoản mới của bạn.'}
                </div>
              </div>

              {isBooster && onJumpToAccountCard && (
                <button
                  type="button"
                  onClick={onJumpToAccountCard}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 border border-amber-400/50 text-amber-200 hover:text-white text-xs font-bold transition-all shadow-[0_0_16px_rgba(245,158,11,0.25)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Xem Tài khoản mới</span>
                  <ArrowDown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                </button>
              )}
            </div>
          )}

          {/* Hành động cụ thể theo vai trò */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            {/* Phía Customer khi Booster báo sự cố */}
            {isCustomer && openerRole === 'BOOSTER' && (
              <>
                <button
                  type="button"
                  onClick={onOpenEditAccount}
                  className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all text-xs sm:text-sm shadow-lg shadow-blue-600/25 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>Cập nhật lại Tài khoản / Mật khẩu</span>
                </button>

                {canCustomerCancelDuringDispute && (
                  <button
                    type="button"
                    onClick={onOpenCancelModal}
                    className="flex-1 py-2.5 px-4 bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 hover:text-rose-200 font-bold rounded-xl flex items-center justify-center gap-2 transition-all border border-rose-500/35 text-xs sm:text-sm cursor-pointer"
                  >
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Hủy đơn &amp; Hoàn tiền 100%</span>
                  </button>
                )}
              </>
            )}

            {/* Phía Admin: dẫn thẳng sang trang Quản lý Tranh chấp thay vì dùng nút rút thay Khách */}
            {isAdmin && (
              <Link
                href="/admin/disputes"
                className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all text-xs sm:text-sm shadow-lg shadow-blue-600/25"
              >
                <Scale className="w-4 h-4 shrink-0" />
                <span>Phân xử tại Quản lý Tranh chấp</span>
              </Link>
            )}

            {/* Nút Rút khiếu nại / Rút báo cáo cho chính người đã mở */}
            {canWithdraw && (
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(true)}
                disabled={isWithdrawingDispute}
                className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all text-xs sm:text-sm shadow-lg shadow-emerald-600/25 disabled:opacity-50 cursor-pointer"
              >
                {isWithdrawingDispute ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <RotateCcw className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {isBooster ? 'Rút báo cáo & Tiếp tục cày' : 'Rút lại khiếu nại'}
                </span>
              </button>
            )}
          </div>

          {/* Ghi chú hỗ trợ nếu đang chờ Admin */}
          {((isBooster && openerRole === 'CUSTOMER') ||
            (isCustomer && openerRole === 'BOOSTER' && !canCustomerCancelDuringDispute)) && (
            <div className="flex items-start gap-2 text-[11.5px] text-zinc-400 pt-1 border-t border-zinc-800/70">
              <Info className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
              <span>
                {isBooster
                  ? 'Đơn hàng đang được Ban Quản Trị xem xét. Hãy trao đổi rõ ràng với khách qua khung chat hoặc giữ lại ảnh chụp màn hình làm bằng chứng đối soát.'
                  : 'Đơn hàng đã phát sinh trận đấu nên không thể tự hủy. Bạn hãy cập nhật lại tài khoản (nếu sai mật khẩu) hoặc chờ Ban Quản Trị đối soát phân xử công bằng.'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Dispute Deadline Card vs. Accepted & Completed Card */}
      {order.status === 'COMPLETED' && (
        hasRated ? (
          <div className="mt-4 p-3.5 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-zinc-950/80 to-emerald-950/30 border border-emerald-500/30 shadow-lg space-y-2.5 relative z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Đơn hàng đã được nghiệm thu hoàn tất</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold shadow-[0_0_12px_rgba(16,185,129,0.25)] whitespace-nowrap shrink-0">
                <CheckCircle2 size={13} className="shrink-0" />
                Đã nghiệm thu &amp; Đánh giá
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              {isBooster
                ? 'Khách hàng đã hoàn tất nghiệm thu và đánh giá đơn hàng. Tiền công đã được quyết toán hoàn toàn vào ví của bạn và thời hạn khiếu nại đã chính thức đóng.'
                : 'Bạn đã hoàn tất nghiệm thu và đánh giá Booster. Tiền công đã được quyết toán hoàn toàn vào ví của Booster và thời hạn khiếu nại đã chính thức đóng.'}
            </p>
          </div>
        ) : isDisputeFinalizedByAdmin ? (
          <div className="mt-4 p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-950/35 via-zinc-950/90 to-cyan-950/20 border border-emerald-500/35 shadow-md space-y-2.5 relative z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm sm:text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  {isBooster
                    ? 'Tranh chấp đã được giải quyết — Đã giải ngân tiền công'
                    : 'Khiếu nại đã được Ban Quản Trị giải quyết'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0">
                <Lock size={12} className="shrink-0" />
                {isBooster ? 'Đã giải ngân ví chính' : 'Quyết định cuối cùng'}
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              {isBooster
                ? 'Ban Quản Trị đã hoàn tất đối soát tranh chấp và phê duyệt thanh toán cho đơn hàng này. Tiền công đã được chuyển trực tiếp vào số dư khả dụng của bạn.'
                : 'Ban Quản Trị đã đối soát bằng chứng và hoàn tất quyết toán đơn hàng theo quyết định cuối cùng. Cổng khiếu nại và đánh giá cho đơn hàng này đã chính thức đóng.'}
            </p>
          </div>
        ) : isBooster && isBoosterAlreadyReleased ? (
          <div className="mt-4 p-3.5 sm:p-5 rounded-2xl bg-emerald-950/25 border border-emerald-500/30 shadow-md space-y-2 relative z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm sm:text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Tiền công đã được giải ngân vào số dư khả dụng</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0">
                <CheckCircle2 size={12} className="shrink-0" />
                Đã quyết toán
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Đơn hàng đã kết thúc đối soát Escrow và tiền công đã được cộng trực tiếp vào số dư khả dụng trong ví của bạn.
            </p>
          </div>
        ) : disputeDeadline ? (
          <div className="mt-4 p-3.5 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 shadow-md space-y-3 relative z-10">
            {/* Title */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
                <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
                <span>{isBooster ? 'Chờ Khách Đánh giá (Tạm giữ)' : 'Thời hạn gửi khiếu nại (nếu có)'}</span>
              </div>
            </div>

            {/* Content: Hạn cuối + Thời gian + Badge đếm ngược */}
            <div className="space-y-1">
              <div className="text-xs text-zinc-400 font-medium">Hạn cuối</div>
              <div className="flex items-center justify-between gap-2 sm:gap-3 flex-wrap">
                <span className="text-lg sm:text-2xl font-bold font-mono text-white tracking-tight">
                  {(() => {
                    const h = disputeDeadline.getHours();
                    const period = h < 6 ? 'Rạng sáng' : h < 12 ? 'Sáng' : h < 18 ? 'Chiều' : 'Tối';
                    return `${format(disputeDeadline, 'HH:mm:ss')} (${period}) • ${format(
                      disputeDeadline,
                      'dd/MM/yyyy'
                    )}`;
                  })()}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 ${
                    disputeRemainingMs > 0
                      ? 'bg-amber-950/50 border-amber-900/60 text-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.15)] animate-pulse'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                  }`}
                >
                  {formatDisputeCountdown(disputeRemainingMs)}
                </span>
              </div>
            </div>

            {/* Footer description */}
            <p className="text-xs text-zinc-400 leading-relaxed pt-1">
              {isBooster ? (
                <span className="text-amber-300/80">
                  Tiền công đơn hàng đang được bảo lưu trong số dư tạm giữ (Pending) theo thời hạn đối soát Escrow của hệ thống. Sau thời hạn này (hoặc khi khách hàng đánh giá nghiệm thu), tiền sẽ tự động chuyển vào số dư khả dụng để rút tiền.
                </span>
              ) : (
                <span>
                  Nếu chưa hài lòng hoặc gặp vấn đề với dịch vụ, đừng ngần ngại gửi khiếu nại để LeoRank hỗ trợ bạn nhé!
                </span>
              )}
            </p>
          </div>
        ) : null
      )}

      {/* Thông báo minh bạch khi Admin đã mở lại đơn để tiếp tục cày */}
      {isAdminResumedInProgress && (
        <div className="mt-4 p-3.5 sm:p-4 rounded-2xl bg-blue-950/25 border border-blue-500/30 flex items-start gap-2.5 text-xs text-blue-200 relative z-10">
          <Scale className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-blue-300">Ban Quản Trị đã mở lại đơn hàng để tiếp tục cày</div>
            <p className="text-zinc-300 leading-relaxed">
              {isBooster
                ? 'Ban Quản Trị đã phê duyệt mở lại đơn. Vui lòng hoàn thành đúng mục tiêu cam kết trước khi báo cáo hoàn thành.'
                : 'Ban Quản Trị đã mở lại đơn để Booster tiếp tục thực hiện. Sau khi đơn báo hoàn thành, bạn vẫn có đầy đủ 24 giờ đối soát và gửi khiếu nại nếu chưa đạt yêu cầu.'}
            </p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="mt-6 space-y-3">
        {/* Khi đơn đang chờ Booster nhận (PAID hoặc PENDING_PAYMENT) và người xem là Customer */}
        {isCustomer && ['PENDING_PAYMENT', 'PAID'].includes(order.status) && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs sm:text-sm flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <p className="font-bold text-amber-200">Đơn hàng đang chờ Booster nhận việc trên Sàn</p>
                <p className="text-xs text-amber-300/80 mt-0.5">
                  Bạn có thể chỉnh sửa thông tin tài khoản hoặc hủy đơn để nhận lại 100%{' '}
                  {isFullPay ? 'tiền thanh toán' : 'tiền cọc'} về ví bất kỳ lúc nào.
                </p>
              </div>
            </div>

            <div
              className={`grid grid-cols-1 ${
                order.serviceType === 'COACHING' || order.details?.is_coaching
                  ? ''
                  : 'sm:grid-cols-2'
              } gap-3`}
            >
              {!(order.serviceType === 'COACHING' || order.details?.is_coaching) && (
                <button
                  onClick={onOpenEditAccount}
                  className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors border border-zinc-700 text-sm shadow-md cursor-pointer"
                >
                  <Pencil className="w-4 h-4 text-blue-400" /> Chỉnh sửa thông tin tài khoản
                </button>
              )}
              <button
                onClick={onOpenCancelModal}
                className="w-full py-3 bg-red-950/40 hover:bg-red-900/60 text-red-400 hover:text-red-300 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors border border-red-500/30 text-sm shadow-md cursor-pointer"
              >
                <XCircle className="w-4 h-4 text-red-500" /> Hủy đơn hàng (Hoàn 100% tiền)
              </button>
            </div>
          </div>
        )}

        {isBooster && order.status === 'APPROVED' && (() => {
          const isCoachingOrder = order.serviceType === 'COACHING' || Boolean(order.details?.is_coaching);
          const isScheduleConfirmed = order.details?.schedule_status === 'CONFIRMED';

          // Với Coaching 1-1: BẮT BUỘC chốt lịch & mở phòng Voice Discord trước khi bấm Bắt đầu buổi Coaching
          if (isCoachingOrder && !isScheduleConfirmed) {
            return (
              <div className="w-full p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-amber-200 leading-relaxed">
                  <CalendarClock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-amber-300">
                      Bước tiếp theo: Xác nhận lịch hẹn Coaching
                    </p>
                    <p className="text-[11px] text-amber-200/80 mt-0.5">
                      Vui lòng bấm <strong>Chốt lịch hẹn</strong> (hoặc đề xuất giờ khác) ở khung Lịch hẹn bên dưới để hệ thống tạo phòng Voice Discord. Nút <strong>Bắt đầu buổi Coaching</strong> sẽ tự động mở sau khi chốt lịch.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('coaching-schedule-section');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs transition-colors cursor-pointer"
                >
                  <span>Đi tới Chốt lịch</span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          }

          return (
            <button
              onClick={() => onUpdateStatus('IN_PROGRESS')}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-blue-500/25"
            >
              <Play className="w-4 h-4" />{' '}
              {isCoachingOrder ? 'Bắt đầu buổi Coaching' : 'Bắt đầu cày'}
            </button>
          );
        })()}
        {isBooster && order.status === 'IN_PROGRESS' && !isAwaitingRemainingPayment && (
          <button
            onClick={() => onUpdateStatus('COMPLETED')}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-600/20 cursor-pointer"
          >
            <CheckSquare className="w-4 h-4" /> Báo cáo hoàn thành
          </button>
        )}

        {/* Nút Chuyển đơn cho Booster khác / Đưa lên Sàn việc làm */}
        {(isBooster || isAdmin) &&
          ['PAID', 'AWAITING_QUOTE', 'APPROVED', 'IN_PROGRESS'].includes(order.status) &&
          !isAwaitingRemainingPayment &&
          onOpenTransferModal && (
            <button
              type="button"
              onClick={onOpenTransferModal}
              className="w-full py-2.5 px-4 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors border border-amber-500/30 text-xs sm:text-sm cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Chuyển đơn cho Booster khác</span>
            </button>
          )}

        {/* Nút báo cáo sai lệch Rank cho Booster (CHỈ áp dụng cho dịch vụ phụ thuộc bậc Rank ở game chưa có API check rank tự động như Liên Quân Mobile; ẩn với Cày theo số trận thắng / Leveling / Mastery / Coaching và khi đã báo cáo hoàn thành) */}
        {isBooster &&
          ['APPROVED', 'IN_PROGRESS', 'PAID'].includes(order.status) &&
          !isAwaitingRemainingPayment &&
          !isApiVerifiedGame(order) &&
          !order.details?.is_matches &&
          !['MATCHES', 'LEVELING', 'MASTERY', 'COACHING'].includes(
            String(order.serviceType || '').toUpperCase()
          ) &&
          onOpenRankMismatchModal && (
          <button
            onClick={onOpenRankMismatchModal}
            className="w-full py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors border border-amber-500/30 text-xs sm:text-sm cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4 text-amber-400" /> Báo cáo sai lệch rank
          </button>
        )}

        {/* Nút Hủy đơn & Hoàn tiền 100% cho Khách nếu đơn Coaching quá hạn 24h chưa bắt đầu */}
        {(() => {
          const isCoachingOrder =
            order.serviceType === 'COACHING' || Boolean(order.details?.is_coaching);
          const scheduledMs = order.details?.scheduled_start_at
            ? new Date(order.details.scheduled_start_at).getTime()
            : NaN;
          const overlapSec = Number(order.details?.voice_attendance?.overlapSeconds || 0);
          const isOverdue24h =
            !Number.isNaN(scheduledMs) && Date.now() - scheduledMs >= 24 * 60 * 60 * 1000;
          const canCancelOverdueCoaching =
            isCustomer &&
            isCoachingOrder &&
            order.status === 'APPROVED' &&
            (Boolean(order.details?.customer_can_cancel_overdue) || isOverdue24h) &&
            overlapSec < 60;

          if (!canCancelOverdueCoaching) return null;
          return (
            <button
              type="button"
              onClick={onOpenCancelModal}
              className="w-full py-3 px-4 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 hover:text-rose-200 font-bold rounded-xl flex items-center justify-center gap-2 transition-all border border-rose-500/40 text-xs sm:text-sm cursor-pointer"
            >
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Hủy đơn &amp; Hoàn tiền 100% (Quá hạn 24h chưa bắt đầu)</span>
            </button>
          );
        })()}

        {/* Nút báo lỗi / khiếu nại:
            - Phía Customer: Hiển thị khi đơn đang thực hiện ('APPROVED', 'IN_PROGRESS') hoặc vừa hoàn thành ('COMPLETED' - trong thời hạn 24h đối soát Escrow)
            - Phía Booster: CHỈ hiển thị trong lúc cày ('APPROVED', 'IN_PROGRESS') để báo sự cố mật khẩu/acc hoặc khiếu nại khách chưa thanh toán nốt.
        */}
        {(
          (isCustomer && ['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(order.status)) ||
          (isBooster && ['APPROVED', 'IN_PROGRESS'].includes(order.status))
        ) && !isDisputeFinalizedByAdmin && (
          hasRated ? (
            <div className="w-full py-3 px-4 bg-emerald-950/20 text-emerald-400 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 border border-emerald-500/25 text-center">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Đơn hàng đã được nghiệm thu &amp; đánh giá — Cổng khiếu nại đã đóng dứt điểm.</span>
            </div>
          ) : isDisputeExpired ? (
            <div className="w-full py-3 px-4 bg-zinc-900/60 text-zinc-400 text-xs font-medium rounded-xl flex items-center justify-center gap-2 border border-zinc-800 text-center">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Đã quá thời hạn 24h khiếu nại — Số tiền đơn hàng đã thuộc hoàn toàn về Booster.</span>
            </div>
          ) : (
            <button
              onClick={onOpenDisputeModal}
              className="w-full py-3 px-4 bg-red-900/20 hover:bg-red-900/40 text-red-400 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors border border-red-500/20 cursor-pointer text-xs sm:text-sm"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {isBooster
                  ? isAwaitingRemainingPayment
                    ? 'Báo lỗi / Khiếu nại chưa thanh toán'
                    : order.serviceType === 'COACHING' || order.details?.is_coaching
                      ? 'Báo sự cố buổi Coaching'
                      : 'Báo sự cố tài khoản / Không thể cày'
                  : order.serviceType === 'COACHING' || order.details?.is_coaching
                    ? 'Báo lỗi / Khiếu nại buổi Coaching'
                    : 'Báo lỗi / Có vấn đề'}
              </span>
            </button>
          )
        )}

        {/* Nút Đánh giá Booster */}
        {canRate && !isDisputeFinalizedByAdmin && (
          <button
            onClick={onOpenRatingModal}
            className="w-full py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-yellow-600/20 cursor-pointer"
          >
            <Star className="w-4 h-4 fill-current" /> Đánh giá Booster
          </button>
        )}

        {/* Thông báo quá hạn đánh giá */}
        {isCustomer && order.status === 'COMPLETED' && !order.rating?.stars && isRatingExpired && !isDisputeFinalizedByAdmin && (
          <div className="w-full py-3 bg-zinc-900/50 text-zinc-500 font-medium rounded-xl flex items-center justify-center gap-2 border border-zinc-800">
            <Clock className="w-4 h-4" /> Đã hết hạn đánh giá (Quá 7 ngày)
          </div>
        )}
      </div>

      {/* ================= CUSTOM CONFIRM MODAL: RÚT KHIẾU NẠI / RÚT BÁO CÁO ================= */}
      {isWithdrawModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={() => {
            if (!isWithdrawingDispute) setIsWithdrawModalOpen(false);
          }}
        >
          <div
            className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[min(680px,calc(100dvh-2rem))] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 p-4 sm:p-6 pb-3 sm:pb-4 border-b border-zinc-800/80 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-extrabold text-white">
                    {isBooster ? 'Rút báo cáo & Tiếp tục cày?' : 'Xác nhận rút lại khiếu nại?'}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5 font-mono">
                    Đơn #{order.orderCode || order._id?.slice(-6).toUpperCase()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isWithdrawingDispute}
                onClick={() => setIsWithdrawModalOpen(false)}
                className="text-zinc-500 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
              <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 leading-relaxed space-y-1.5">
                <p>
                  {isBooster
                    ? 'Khi rút báo cáo sự cố, trạng thái tranh chấp sẽ được đóng lại và đơn hàng trở về trạng thái trước đó để bạn tiếp tục cày bình thường.'
                    : 'Khi rút lại khiếu nại, đơn hàng sẽ được mở khóa và tiếp tục theo lộ trình trước đó (nếu tiền công Booster đang bị tạm giữ do khiếu nại sẽ được giải tỏa tương ứng).'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 p-4 sm:p-6 pt-3 sm:pt-4 border-t border-zinc-800/80 shrink-0">
              <button
                type="button"
                disabled={isWithdrawingDispute}
                onClick={() => setIsWithdrawModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isWithdrawingDispute}
                onClick={handleConfirmWithdraw}
                className="px-4 sm:px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isWithdrawingDispute ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{isBooster ? 'Xác nhận tiếp tục cày' : 'Xác nhận rút khiếu nại'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
