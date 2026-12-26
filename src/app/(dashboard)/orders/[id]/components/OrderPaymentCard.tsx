'use client';

import React from 'react';
import {
  DollarSign,
  CheckCircle2,
  History,
  ArrowDownLeft,
  ArrowUpRight,
  Star,
} from 'lucide-react';
import { getBoosterOrderValue, getBoosterDepositValue } from '@/lib/orderPricing';

interface OrderPaymentCardProps {
  order: any;
  isBooster: boolean;
  transactions: any[];
}

export default function OrderPaymentCard({
  order,
  isBooster,
  transactions,
}: OrderPaymentCardProps) {
  const totalAmount = Number(order.pricing?.total_amount || 0);
  const depositAmount = Number(order.pricing?.deposit_amount || 0);
  const explicitFeePercent =
    typeof order.pricing?.platform_fee_percent === 'number'
      ? order.pricing.platform_fee_percent
      : typeof order.snapshot?.platformFeePercent === 'number'
      ? order.snapshot.platformFeePercent
      : null;
  const explicitPlatformFee =
    order.pricing?.platform_fee !== undefined && order.pricing?.platform_fee !== null
      ? Number(order.pricing.platform_fee)
      : order.pricing?.service_fee !== undefined && order.pricing?.service_fee !== null
      ? Number(order.pricing.service_fee)
      : null;
  const serviceAmount = Number(
    order.pricing?.service_amount ||
      (Number(order.pricing?.base_price || 0) +
        Number(order.pricing?.option_fees || order.pricing?.addons_cost || 0)) ||
      (isBooster
        ? getBoosterOrderValue(order.pricing)
        : explicitPlatformFee !== null
        ? Math.max(0, totalAmount - explicitPlatformFee)
        : explicitFeePercent !== null && totalAmount > 0
        ? Math.round(totalAmount / (1 + explicitFeePercent / 100))
        : totalAmount)
  );
  const isZeroSettledRefund = Boolean(
    ['COMPLETED', 'CANCELLED'].includes(String(order.status || '').toUpperCase()) &&
      (order.pricing?.final_amount === 0 ||
        order.snapshot?.actualAmount === 0 ||
        order.pricing?.settlement_status === 'REFUND_NEEDED')
  );
  // Khi đơn quyết toán 0đ hoàn cọc 100%, backend ghi platform_fee = 0 để không cộng nhầm doanh thu sàn;
  // trên bảng cấu trúc đơn gốc vẫn hiển thị đúng phí sàn gốc (totalAmount - serviceAmount) để phép cộng khớp 100%.
  const platformFee =
    explicitPlatformFee !== null && !(isZeroSettledRefund && explicitPlatformFee === 0 && totalAmount > serviceAmount)
      ? Math.max(0, explicitPlatformFee)
      : Math.max(0, totalAmount - serviceAmount);
  const actualFeeBase =
    totalAmount > platformFee ? totalAmount - platformFee : serviceAmount;
  const derivedFeePercent =
    actualFeeBase > 0 && platformFee > 0
      ? Math.round((platformFee / actualFeeBase) * 1000) / 10
      : 0;
  const platformFeePercent =
    derivedFeePercent > 0 &&
    (explicitFeePercent === null || Math.abs(explicitFeePercent - derivedFeePercent) > 0.5)
      ? derivedFeePercent
      : explicitFeePercent !== null
      ? explicitFeePercent
      : derivedFeePercent;
  const platformFeePercentLabel = Number.isInteger(platformFeePercent)
    ? `${platformFeePercent}%`
    : `${platformFeePercent.toFixed(1)}%`;
  const isUnpaidPendingOrder =
    ['AWAITING_QUOTE', 'QUOTE_SUBMITTED', 'PENDING_PAYMENT'].includes(order.status) &&
    !order.payment?.deposit_paid &&
    !order.payment?.final_paid;
  const remainingAmount = isUnpaidPendingOrder
    ? totalAmount
    : Number(order.pricing?.remaining_amount ?? Math.max(0, totalAmount - depositAmount));
  const effectiveDepositAmount = isUnpaidPendingOrder ? 0 : depositAmount;
  const isFullyPaid =
    !isUnpaidPendingOrder &&
    Boolean(order.payment?.final_paid || (order.payment?.deposit_paid && depositAmount >= totalAmount));
  const boosterEarning = getBoosterOrderValue(order.pricing);
  const depositPercent =
    order.pricing?.deposit_percent ||
    (totalAmount > 0 ? Math.round((depositAmount / totalAmount) * 100) : 100);

  return (
    <>
      {/* Payment Info */}
      <div>
        <h3 className="text-sm font-bold text-zinc-400 uppercase mb-3 flex items-center gap-2">
          <DollarSign className="w-4 h-4" /> Chi tiết tài chính & Ký quỹ
        </h3>
        <div className="bg-zinc-950 p-3 sm:p-4 rounded-xl border border-zinc-800 space-y-2.5 sm:space-y-3 text-sm">
          {Boolean(
            isBooster &&
              (order.pricing?.funding_source === 'PLATFORM' ||
                (order.pricing?.platform_subsidy && Number(order.pricing.platform_subsidy) > 0))
          ) && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1 mb-2">
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <CheckCircle2 size={14} className="shrink-0" />
                <span>Voucher do Hệ thống LeoRank tài trợ 100%</span>
              </div>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                Khách hàng sử dụng voucher tri ân{' '}
                <b className="text-white font-mono">{order.pricing?.coupon_code || ''}</b> (
                {Number(
                  order.pricing?.platform_subsidy || order.pricing?.discount_amount || 0
                ).toLocaleString()}{' '}
                đ). Khoản này được Sàn tài trợ bù đủ, thu nhập của bạn được{' '}
                <b className="text-emerald-400">bảo toàn trọn vẹn 100%</b> theo giá niêm yết!
              </p>
            </div>
          )}

          {Boolean(
            isBooster &&
              (order.pricing?.listed_price || order.pricing?.original_price) &&
              order.pricing?.discount_amount &&
              Number(order.pricing.discount_amount) > 0
          ) && (
            <>
              <div className="flex justify-between items-center gap-2 text-xs text-zinc-400">
                <span className="min-w-0">Giá niêm yết dịch vụ:</span>
                <span className="font-mono text-zinc-300 whitespace-nowrap shrink-0">
                  {Number(order.pricing.listed_price || order.pricing.original_price).toLocaleString()} đ
                </span>
              </div>
              <div className="flex justify-between items-center gap-2 text-xs text-emerald-400">
                <span className="min-w-0">
                  {order.pricing.funding_source === 'BOOSTER'
                    ? 'Mã giảm giá riêng của Booster:'
                    : 'Voucher giảm giá (Khách dùng):'}
                </span>
                <span className="font-mono whitespace-nowrap shrink-0">
                  -{Number(order.pricing.discount_amount).toLocaleString()} đ{' '}
                  {order.pricing.funding_source === 'PLATFORM'
                    ? '(Sàn bù 100%)'
                    : order.pricing.funding_source === 'BOOSTER'
                    ? '(Trừ vào thu nhập Booster)'
                    : ''}
                </span>
              </div>
            </>
          )}

          {/* Cấu trúc chi tiết tài chính đối soát minh bạch */}
          {order.status === 'AWAITING_QUOTE' ? (
            <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-xs text-cyan-200 leading-relaxed">
              Đơn hàng đang ở trạng thái <strong>Chờ Booster báo giá</strong>. Chi phí dịch vụ, phí sàn và mã QR thanh toán sẽ hiển thị ngay khi Booster gửi báo giá.
            </div>
          ) : (
          <div className="space-y-2 text-xs">
            {/* 1. Tạm tính gói cày / Thu nhập dịch vụ */}
            <div className="flex justify-between items-center gap-2 text-zinc-400">
              <span className="min-w-0">{isBooster ? 'Thu nhập dịch vụ dự kiến (100%):' : 'Tạm tính gói dịch vụ:'}</span>
              <span className={`font-mono font-bold whitespace-nowrap shrink-0 ${isBooster ? 'text-emerald-400' : 'text-zinc-200'}`}>
                {(isBooster ? boosterEarning : serviceAmount).toLocaleString()} đ
              </span>
            </div>

            {/* 2. Phí nền tảng Admin */}
            <div className="flex justify-between items-center gap-2 text-zinc-400">
              <span className="min-w-0">Phí nền tảng Admin ({platformFeePercentLabel}):</span>
              <span className="font-mono text-zinc-300 whitespace-nowrap shrink-0">
                {platformFee.toLocaleString()} đ
              </span>
            </div>

            {/* 3. Tổng giá trị đơn hàng */}
            <div className="flex justify-between items-center gap-2 pt-1.5 border-t border-zinc-800/60 text-sm">
              <span className="text-zinc-300 font-semibold min-w-0">Tổng giá trị đơn hàng:</span>
              <span className="font-mono font-extrabold text-white whitespace-nowrap shrink-0">
                {totalAmount.toLocaleString()} đ
              </span>
            </div>

            {isZeroSettledRefund ? (
              <div className="pt-1.5 border-t border-zinc-800/60 space-y-2">
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="min-w-0">Quyết toán thực tế (0 tiến độ):</span>
                  <span className="font-mono font-bold text-zinc-300 whitespace-nowrap shrink-0">0 đ (Phí sàn: 0 đ)</span>
                </div>
                <div className="flex justify-between items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                  <span className="text-emerald-300 font-semibold inline-flex items-center gap-1.5 min-w-0">
                    <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
                    <span>Đã hoàn 100% cọc về ví khách:</span>
                  </span>
                  <span className="font-mono font-extrabold text-emerald-400 whitespace-nowrap shrink-0">
                    +{depositAmount.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
            ) : (
              <>
                {/* 4. Tiền cọc / Thanh toán ký quỹ Escrow */}
                <div className="flex justify-between items-center gap-2 pt-1">
                  <span className="text-zinc-400 flex items-center gap-1.5 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${isFullyPaid ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`}></span>
                    <span className="leading-snug">
                      {isFullyPaid ? (
                        isBooster ? (
                          <>
                            <span className="sm:hidden">Đã thanh toán (Escrow):</span>
                            <span className="hidden sm:inline">Khách đã thanh toán (Escrow giữ):</span>
                          </>
                        ) : (
                          <>
                            <span className="sm:hidden">Đã thanh toán (Escrow):</span>
                            <span className="hidden sm:inline">Đã thanh toán (100% - Escrow giữ):</span>
                          </>
                        )
                      ) : isBooster ? (
                        <>
                          <span className="sm:hidden">Khách đã cọc (Escrow):</span>
                          <span className="hidden sm:inline">Khách đã cọc (Escrow giữ):</span>
                        </>
                      ) : (
                        <>
                          <span className="sm:hidden">Tiền cọc ({depositPercent}%):</span>
                          <span className="hidden sm:inline">{`Tiền cọc (${depositPercent}% - Escrow giữ):`}</span>
                        </>
                      )}
                    </span>
                  </span>
                  <span className={`font-mono font-bold whitespace-nowrap shrink-0 ${isFullyPaid ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {effectiveDepositAmount.toLocaleString('vi-VN')} đ
                  </span>
                </div>

                {/* 5. Còn phải thanh toán / Quyết toán */}
                <div className="flex justify-between items-center gap-2 pt-1.5 border-t border-zinc-800/40">
                  <span className="text-zinc-400 min-w-0">
                    {isFullyPaid
                      ? 'Quyết toán:'
                      : isBooster
                      ? 'Khách còn phải trả:'
                      : 'Còn phải thanh toán:'}
                  </span>
                  {isFullyPaid ? (
                    <span className="font-bold text-emerald-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                      <CheckCircle2 size={13} className="shrink-0" />
                      <span>Đã thanh toán 100%</span>
                    </span>
                  ) : (
                    <span className="font-mono font-bold text-rose-400 whitespace-nowrap shrink-0">
                      {remainingAmount.toLocaleString('vi-VN')} đ
                    </span>
                  )}
                </div>
              </>
            )}

            {isBooster && !isZeroSettledRefund && (
              <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-400 space-y-1 mt-2">
                <div className="flex justify-between items-center gap-2">
                  <span className="min-w-0 whitespace-nowrap">
                    <span className="sm:hidden">Thu nhập:</span>
                    <span className="hidden sm:inline">Trạng thái thù lao:</span>
                  </span>
                  <span className={`font-semibold whitespace-nowrap shrink-0 ${order.payment?.booster_received_pending ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {order.payment?.booster_received_pending ? 'Đã ghi nhận Thu nhập CTV' : 'Đang tạm giữ trong Escrow'}
                  </span>
                </div>
                {!order.payment?.booster_received_pending && (
                  <p className="text-[10px] text-zinc-500 leading-relaxed">
                    * {isFullyPaid ? 'Tiền đơn hàng' : 'Tiền cọc'} được giữ an toàn trong Escrow. Sau khi bạn hoàn thành và đơn quyết toán thành công, toàn bộ thù lao sẽ được ghi nhận vào mục Thu nhập CTV của bạn.
                  </p>
                )}
              </div>
            )}
          </div>
          )}
        </div>
      </div>

      {/* Transaction History */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
            <History className="w-4 h-4 text-zinc-400" />
            <span>Lịch sử giao dịch</span>
          </h3>
          {transactions.length > 0 && (
            <span className="text-[11px] font-mono font-semibold text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-full">
              {transactions.length} GD
            </span>
          )}
        </div>
        <div className="bg-zinc-950/90 border border-zinc-800/90 rounded-2xl overflow-hidden shadow-inner">
          {transactions.length > 0 ? (
            <div className="divide-y divide-zinc-800/80">
              {transactions.map((tx: any) => {
                const isPositive = tx.amount > 0;
                const formattedAmount = `${isPositive ? '+' : '-'}${Math.abs(Number(tx.amount || 0)).toLocaleString('vi-VN')} đ`;
                const txDate = new Date(tx.createdAt);
                const dateLabel = `${txDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })} • ${txDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;

                const txTitle =
                  tx.type === 'PAYMENT_HOLD'
                    ? order.pricing?.deposit_percent && order.pricing.deposit_percent < 100
                      ? `Đặt cọc đơn (${order.pricing.deposit_percent}%)`
                      : 'Thanh toán đơn (Escrow)'
                    : tx.type === 'PAYMENT_RELEASE'
                      ? 'Giải ngân / Thanh toán'
                      : tx.type === 'REFUND'
                        ? tx.metadata?.isNegativeProgressCompensation
                          ? 'Bồi thường tụt điểm'
                          : 'Hoàn tiền về ví'
                        : tx.type === 'DISPUTE_PENALTY'
                          ? 'Trích bồi thường tụt điểm'
                          : tx.type === 'TIP_SENT'
                            ? 'Gửi tiền Tip cho Booster'
                            : tx.type === 'TIP_RECEIVED'
                              ? 'Nhận tiền Tip từ khách'
                              : tx.description && !tx.description.startsWith('BankAPINotify')
                                ? tx.description
                                : tx.type === 'DEPOSIT'
                                  ? 'Nạp tiền vào tài khoản'
                                  : tx.type;

                return (
                  <div
                    key={tx._id}
                    className="px-3 py-2.5 sm:px-3.5 sm:py-3 flex items-center justify-between gap-2.5 hover:bg-zinc-900/60 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          isPositive
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                        }`}
                      >
                        {isPositive ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className="text-xs sm:text-[13px] font-semibold text-zinc-100 leading-snug truncate"
                          title={txTitle}
                        >
                          {txTitle}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-zinc-500 font-mono mt-0.5 whitespace-nowrap">
                          {dateLabel}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right pl-1">
                      <div
                        className={`font-mono font-bold text-xs sm:text-sm whitespace-nowrap tabular-nums ${
                          isPositive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formattedAmount}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-6 text-center text-zinc-500 text-xs">
              Chưa có giao dịch nào được ghi nhận.
            </div>
          )}
        </div>
      </div>

      {/* Hiển thị chi tiết Đánh giá (Nếu đã đánh giá) */}
      {order.rating && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <h3 className="text-sm font-bold text-zinc-400 uppercase mb-3 flex items-center gap-2">
            <Star className="w-4 h-4" /> {isBooster ? 'Đánh giá từ Khách hàng' : 'Đánh giá của bạn'}
          </h3>
          <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3">
            {(() => {
              const stars =
                typeof order.rating.stars === 'number'
                  ? order.rating.stars
                  : typeof order.rating.rating === 'number'
                  ? order.rating.rating
                  : 5;
              const label =
                stars === 5
                  ? 'Tuyệt vời'
                  : stars === 4
                  ? 'Rất tốt'
                  : stars === 3
                  ? 'Bình thường'
                  : stars === 2
                  ? 'Tệ'
                  : 'Rất tệ';
              return (
                <div className="flex items-center gap-2 text-yellow-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={18}
                      className={i < stars ? 'fill-current' : 'text-zinc-700'}
                    />
                  ))}
                  <span className="text-white font-bold ml-2">{label}</span>
                </div>
              );
            })()}
            {(order.rating.comment || order.review) && (
              <div className="p-3 bg-zinc-900 rounded-lg text-sm text-zinc-300 italic border border-zinc-800 break-words whitespace-pre-wrap">
                &quot;{order.rating.comment || order.review}&quot;
              </div>
            )}
            <div className="text-[10px] text-zinc-500 font-mono">
              Gửi lúc: {new Date(order.rating.createdAt || order.updatedAt).toLocaleString('vi-VN')}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
