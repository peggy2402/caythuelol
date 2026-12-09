    'use client';

import { useState, useMemo, useEffect } from 'react';
import { CheckCircle2, AlertCircle, TrendingUp, DollarSign, Info, AlertTriangle, Wallet, RefreshCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import SparklineChart from '@/components/SparklineChart';
import {
  AOV_RANK_LADDER,
  calculateAovOddStarTargetRank,
  calculateAovStarDifferencePricing,
  matchAovLadderIndex,
} from '@/lib/aov';

interface NetWinsOrderViewProps {
  order: any;
  isBooster: boolean;
  isCustomer: boolean;
  onPayRemaining?: (amount: number) => void;
  onRefund?: (amount: number) => void;
}

export default function NetWinsOrderView({ order, isBooster, isCustomer, onPayRemaining, onRefund }: NetWinsOrderViewProps) {
  const { details = {}, pricing = {}, match_history = [] } = order || {};
  const gameCode = (order?.game || order?.gameCode || details?.game || order?.snapshot?.gameCode || 'LOL').toUpperCase();
  const isAov = ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes(gameCode);
  
  // Xác định rõ cày điểm / sao (Point Boost) hay cày số trận thắng (Net Wins Games)
  const isPointBoost = Boolean(
    details?.is_point_boost ||
    details?.calc_mode === 'BY_LP' ||
    details?.calc_mode === 'BY_STAR' ||
    details?.segment
  );
  const calcMode = isPointBoost ? 'BY_LP' : (details?.calc_mode || 'BY_GAMES');
  const unit = details?.unit || (isAov ? 'Sao' : 'LP');

  // Tự đồng bộ dữ liệu sao cho đơn Liên Quân (đặc biệt với các đơn đã qua RANK_MISMATCH trước khi backend sync đủ field)
  const aovSyncedMeta = useMemo(() => {
    if (!isAov || !details?.current_rank || !details?.desired_rank) return null;
    const fromIdx = matchAovLadderIndex(details.current_rank);
    const fromStep = fromIdx >= 0 ? AOV_RANK_LADDER[fromIdx] : null;
    const isOddStar = Boolean(details?.is_odd_star || (fromStep && !fromStep.isHighRank));

    const existingRates: Record<string, number> = {};
    if (Array.isArray(details?.star_breakdown)) {
      for (const seg of details.star_breakdown) {
        if (seg?.tierId && Number(seg?.ratePerStar || seg?.rate) > 0) {
          existingRates[seg.tierId] = Number(seg.ratePerStar || seg.rate);
        }
      }
    }

    const confirmedMismatch = Boolean(
      order?.mismatch_info &&
        !order.mismatch_info.isTargetExceeded &&
        order.status !== 'RANK_MISMATCH' &&
        order.mismatch_info.resolutionAction !== 'CANCELLED',
    );

    const rawGained = parseInt(details?.gained_points ?? 0);
    const diff = calculateAovStarDifferencePricing(
      details.current_rank,
      details.desired_rank,
      Object.keys(existingRates).length > 0 ? existingRates : undefined,
    );

    // Tự sửa dữ liệu bị lệch (VD: đơn cũ đã xác nhận sai lệch Rank trước khi backend đồng bộ đủ field)
    const needsSelfHeal = diff.totalStars > 0 && diff.totalStars !== rawGained;

    return {
      isOddStar,
      fromStep,
      diff,
      needsSelfHeal,
      confirmedMismatch,
    };
  }, [isAov, details?.current_rank, details?.desired_rank, details?.is_odd_star, details?.gained_points, details?.star_breakdown, order?.mismatch_info, order?.status]);

  const start_lp = aovSyncedMeta?.needsSelfHeal
    ? aovSyncedMeta.diff.startStars
    : parseInt(details?.start_lp ?? details?.current_points ?? 0);
  const target_lp = aovSyncedMeta?.needsSelfHeal
    ? aovSyncedMeta.diff.targetStars
    : parseInt(details?.target_lp ?? details?.desired_points ?? details?.target_points ?? (start_lp + (details?.gained_points || 0)));
  const current_lp = aovSyncedMeta?.needsSelfHeal
    ? aovSyncedMeta.diff.startStars
    : parseInt(details?.current_lp ?? details?.current_points ?? start_lp);
  const gained_target = aovSyncedMeta?.needsSelfHeal
    ? aovSyncedMeta.diff.totalStars
    : parseInt(details?.gained_points ?? Math.max(1, target_lp - start_lp));
  const num_games = aovSyncedMeta?.needsSelfHeal
    ? aovSyncedMeta.diff.totalStars
    : parseInt(details?.num_games ?? (isPointBoost ? gained_target : 1));
  const unit_price_per_lp = aovSyncedMeta?.needsSelfHeal
    ? aovSyncedMeta.diff.effectiveUnitPrice
    : parseFloat(details?.unit_price_per_lp ?? details?.rate ?? 0);
  const effectiveStarBreakdown = aovSyncedMeta?.needsSelfHeal
    ? aovSyncedMeta.diff.breakdown
    : details?.star_breakdown;
  const modifier_pct = parseFloat(details?.modifier_pct ?? 0);
  
  // State để lưu thông tin Booster đầy đủ (bao gồm config)
  const [boosterData, setBoosterData] = useState<any>(order.boosterId);

  // Effect: Đảm bảo luôn có boosterData đầy đủ
  useEffect(() => {
      const bId = order.boosterId;
      // Kiểm tra xem đã có config chưa (booster_info hoặc games)
      const hasConfig = bId && typeof bId === 'object' && (bId.booster_info || bId.games);
      
      if (!hasConfig && bId) {
          const id = typeof bId === 'string' ? bId : bId._id;
          if (id) {
              fetch(`/api/boosters/${id}`)
                  .then(res => res.json())
                  .then(data => { if (data.booster) setBoosterData(data.booster); })
                  .catch(err => console.error("Failed to fetch booster config", err));
          }
      } else {
          setBoosterData(bId);
      }
  }, [order.boosterId]);

  // --- LOGIC TÍNH TOÁN THỰC TẾ (REAL-TIME SETTLEMENT) ---
  const settlement = useMemo(() => {
    let actualBasePrice = 0;
    let progressText = '';
    let progressPercent = 0;
    const start = start_lp;
    const current = current_lp;
    const target = target_lp;
    const targetDiff = Math.max(1, gained_target || (target - start));

    // 1. GIÁ DỊCH VỤ GỐC (base LP/Games) & DOANH THU BOOSTER GỐC (bao gồm cả Add-ons, không gồm phí sàn Admin)
    const originalBaseOnly = Number(pricing.base_price ?? pricing.original_price ?? 0) || (
        calcMode === 'BY_LP' 
            ? targetDiff * (unit_price_per_lp || 0)
            : (num_games || 0) * (unit_price_per_lp || 0) * (details?.lp_gain || 20)
    );
    const platformFeeAmount = Number(pricing.service_fee ?? pricing.platform_fee ?? 0);

    // 2. TỔNG GIÁ ĐƠN GỐC (Dành cho Customer: gồm cả Add-ons + phí dịch vụ sàn của Admin)
    const originalCustomerTotal = Number(pricing.total_amount ?? pricing.final_price ?? originalBaseOnly);

    // Doanh thu đơn gốc thực sự của Booster (bao gồm base + options/addons, khớp thẻ Chi tiết tài chính)
    const originalBoosterBase =
      (aovSyncedMeta?.confirmedMismatch && Number(pricing.service_amount) > 0
        ? Number(pricing.service_amount)
        : 0) ||
      Number(pricing.booster_order_value ?? pricing.booster_earnings ?? 0) ||
      (platformFeeAmount > 0 ? Math.max(0, originalCustomerTotal - platformFeeAmount) : 0) ||
      Math.round(originalBaseOnly + Number(pricing.option_fee ?? 0));

    // 3. TỶ LỆ PHÍ SÀN (Platform Fee Rate - Khoản phí thuộc về Admin)
    let feeRate = 0;
    if (typeof pricing.platform_fee_percent === 'number' && pricing.platform_fee_percent > 0) {
        feeRate = pricing.platform_fee_percent / 100;
    } else if (typeof order?.snapshot?.platformFeePercent === 'number' && order.snapshot.platformFeePercent > 0) {
        feeRate = order.snapshot.platformFeePercent / 100;
    } else if (originalBoosterBase > 0 && platformFeeAmount > 0) {
        feeRate = platformFeeAmount / originalBoosterBase;
    } else if (originalCustomerTotal > originalBoosterBase && originalBoosterBase > 0) {
        feeRate = (originalCustomerTotal - originalBoosterBase) / originalBoosterBase;
    } else {
        feeRate = 0.02; // Mặc định 2% phí sàn
    }

    // 4. TÍNH GIÁ GỐC THỰC TẾ (actualBasePrice) THEO TIẾN ĐỘ THỰC TẾ — ĐỒNG BỘ 100% VỚI BACKEND PRICING ENGINE
    // Hỗ trợ chính sách "Trần tràn 1 trận chốt cuối" (Single-Match Spillover Cap: tối đa +25 LP/RR cho LMHT/Valorant, 0 cho Sao Liên Quân)
    let rawGainedLp = 0;
    let effectiveCurrentLp = current;
    let isNegativeOrZeroProgress = false;
    let overTargetBilled = 0;
    let overTargetIgnored = 0;

    const overTargetPolicy = order?.snapshot?.overTargetPolicySnapshot;
    const allowOverTarget =
      overTargetPolicy?.allowOverTarget !== undefined && overTargetPolicy?.chargeOverTarget !== undefined
        ? Boolean(overTargetPolicy.allowOverTarget && overTargetPolicy.chargeOverTarget)
        : !isAov && calcMode === 'BY_LP';
    const maxOverTargetUnits = allowOverTarget
      ? Math.max(0, Number(overTargetPolicy?.maxOverTargetUnits ?? (isAov ? 0 : 25)))
      : 0;

    if (calcMode === 'BY_LP') {
        const totalLpChange = match_history?.reduce((sum: number, m: any) => sum + (Number(m.lp_change) || 0), 0) || 0;
        const gained = match_history.length > 0 ? totalLpChange : (current - start);
        rawGainedLp = gained;
        effectiveCurrentLp = match_history.length > 0 ? start + totalLpChange : current;

        // Quy tắc 8.4 (pricing-engine.service.ts): Cày tụt điểm (Delta <= 0) -> Actual = 0 đ (không tính tiền công âm)
        if (gained <= 0) {
            isNegativeOrZeroProgress = true;
            actualBasePrice = 0;
        } else if (gained <= targetDiff) {
            actualBasePrice = gained * (unit_price_per_lp || 0);
        } else {
            // Vượt mục tiêu: chỉ tính tràn cho ĐÚNG trận đầu tiên chạm mốc >= targetDiff, tối đa +maxOverTargetUnits
            let eligibleTotalUnits = targetDiff;
            if (allowOverTarget && maxOverTargetUnits > 0) {
                let firstCrossedDelta = gained;
                if (Array.isArray(match_history) && match_history.length > 0) {
                    let running = 0;
                    for (const m of match_history) {
                        running += Number(m?.lp_change) || 0;
                        if (running >= targetDiff) {
                            firstCrossedDelta = running;
                            break;
                        }
                    }
                }
                eligibleTotalUnits = Math.min(gained, firstCrossedDelta, targetDiff + maxOverTargetUnits);
            }
            overTargetBilled = Math.max(0, eligibleTotalUnits - targetDiff);
            overTargetIgnored = Math.max(0, gained - eligibleTotalUnits);
            actualBasePrice = eligibleTotalUnits * (unit_price_per_lp || 0);
        }
        progressText = `${gained > 0 ? '+' : ''}${gained} / ${targetDiff} ${unit}`;
        progressPercent = gained <= 0 ? 0 : Math.min(100, Math.round((gained / targetDiff) * 100));
    } else { // BY_GAMES
        const wins = match_history?.filter((m: any) => m.result === 'WIN').length || 0;
        const losses = match_history?.filter((m: any) => m.result === 'LOSS').length || 0;
        const netWins = wins - losses;
        const totalLpGained = match_history?.reduce((sum: number, m: any) => sum + (parseInt(m.lp_change) || 0), 0) || 0;
        rawGainedLp = totalLpGained;

        if (totalLpGained <= 0) {
            isNegativeOrZeroProgress = true;
            actualBasePrice = 0;
        } else {
            actualBasePrice = totalLpGained * (unit_price_per_lp || 0);
        }
        const safeGames = Math.max(1, num_games || 1);
        progressText = `${netWins}/${num_games || 0} Trận (Net) [${totalLpGained > 0 ? '+' : ''}${totalLpGained} ${unit}]`;
        progressPercent = Math.min(100, Math.round((Math.max(0, netWins) / safeGames) * 100));
    }

    // 5. Elo Fee & Options Fee (chỉ cộng khi có tiến độ dương > 0; theo mục 8.4 nếu Delta <= 0 thì toàn bộ actual = 0)
    const eloFeeValue = isNegativeOrZeroProgress ? 0 : actualBasePrice * ((modifier_pct || 0) / 100);
    let actualOptionsFee = 0;
    const originalOptions = order.options || {};
    const recordedOptionFees = Number(
      pricing.option_fees ??
        pricing.addons_cost ??
        pricing.option_fee ??
        order.snapshot?.addonsSnapshot?.reduce((s: number, a: any) => s + Number(a?.cost || 0), 0) ??
        0
    );

    if (!isNegativeOrZeroProgress && actualBasePrice > 0) {
        if (recordedOptionFees > 0 && originalBaseOnly > 0) {
            // Tính chuẩn Pro-rata theo tỷ lệ tiến độ thực tế trên tổng phí Add-ons đã chốt của đơn
            const progressRatio = Math.min(1, actualBasePrice / originalBaseOnly);
            actualOptionsFee = Math.round(recordedOptionFees * progressRatio);
        } else {
            let boosterOptionsConfig = boosterData?.booster_info?.service_settings?.options;
            if (!boosterOptionsConfig && boosterData?.games) {
                const matchedGame =
                  boosterData.games.find((g: any) => (g.gameCode || '').toUpperCase() === gameCode) ||
                  boosterData.games.find((g: any) => g.gameCode === 'LOL');
                boosterOptionsConfig = matchedGame?.metadata?.options || {};
            }
            boosterOptionsConfig = boosterOptionsConfig || {};

            if ((originalOptions.express || originalOptions.flash) && boosterOptionsConfig.express > 0) {
                actualOptionsFee += actualBasePrice * (boosterOptionsConfig.express / 100);
            }
            if (originalOptions.duo && boosterOptionsConfig.duo > 0) {
                actualOptionsFee += actualBasePrice * (boosterOptionsConfig.duo / 100);
            }
            if (originalOptions.specificChamps && boosterOptionsConfig.specificChamps > 0) {
                actualOptionsFee += actualBasePrice * (boosterOptionsConfig.specificChamps / 100);
            }
            if (Array.isArray(originalOptions.schedule) && originalOptions.schedule.length > 0 && boosterOptionsConfig.schedule && boosterOptionsConfig.scheduleFee > 0) {
                actualOptionsFee += actualBasePrice * (boosterOptionsConfig.scheduleFee / 100);
            }
            if ((originalOptions.streaming || originalOptions.livestream) && boosterOptionsConfig.streaming > 0) {
                actualOptionsFee += boosterOptionsConfig.streaming;
            }
        }
    }

    // 6. TỔNG THU NHẬP THỰC TẾ CỦA BOOSTER (Không tính phí sàn của Admin, chặn sàn >= 0)
    const boosterActualTotal = isNegativeOrZeroProgress
      ? 0
      : Math.max(0, Math.round(actualBasePrice + eloFeeValue + actualOptionsFee));

    // 7. PHÍ SÀN ADMIN THỰC TẾ (chặn sàn >= 0)
    const actualAdminFee = boosterActualTotal > 0 ? Math.round(boosterActualTotal * feeRate) : 0;

    // 8. TỔNG GIÁ TRỊ THỰC TẾ CỦA CUSTOMER (Gồm cả phí sàn Admin, chặn sàn >= 0)
    const customerActualTotal = Math.max(0, Math.round(boosterActualTotal + actualAdminFee));

    // 9. TIỀN CỌC ĐÃ THANH TOÁN VÀO ESCROW (Luôn dùng đúng số tiền thực tế Escrow đang giữ)
    const customerPaidDeposit = Number(pricing.deposit_amount ?? pricing.total_amount ?? 0);
    const depositPercent = pricing.deposit_amount && pricing.total_amount 
        ? Math.round((pricing.deposit_amount / pricing.total_amount) * 100) 
        : 100;
    const depositRatio = depositPercent / 100;

    // Phần tiền cọc tương ứng của Booster (không bao gồm phần cọc phí sàn Admin)
    const boosterPaidDeposit = Math.round(originalBoosterBase * depositRatio);

    // 10. SỐ TIỀN CÒN LẠI / HOÀN LẠI & BỒI THƯỜNG TỤT ĐIỂM (Mô hình B)
    // - Khách cần bù thêm (> 0) hoặc được hoàn lại (< 0). Số hoàn cọc Escrow tối đa = 100% tiền cọc đã nộp.
    const customerRemaining = customerActualTotal - customerPaidDeposit;
    const refundAmount = customerRemaining < 0
      ? Math.min(customerPaidDeposit, Math.abs(customerRemaining))
      : 0;

    // - Bồi thường tụt điểm (trích từ Booster, không tính Add-ons & phí sàn, trần 100% giá base)
    const effectiveUnitPrice =
      unit_price_per_lp > 0
        ? unit_price_per_lp
        : originalBaseOnly > 0 && targetDiff > 0
          ? originalBaseOnly / targetDiff
          : 0;
    const maxPenaltyCap = Math.round(
      originalBaseOnly > 0 ? originalBaseOnly : targetDiff * effectiveUnitPrice,
    );
    const snapshotPenalty =
      order.status === 'COMPLETED' && typeof order?.snapshot?.boosterPenaltyAmount === 'number'
        ? Math.max(0, Number(order.snapshot.boosterPenaltyAmount))
        : null;
    const boosterPenaltyAmount =
      snapshotPenalty !== null
        ? snapshotPenalty
        : rawGainedLp < 0 && effectiveUnitPrice > 0
          ? Math.min(maxPenaltyCap, Math.round(Math.abs(rawGainedLp) * effectiveUnitPrice))
          : 0;
    const totalCustomerReturn = refundAmount + boosterPenaltyAmount;

    // - Booster sẽ nhận thêm về ví khi hoàn thành (phần còn lại so với cọc dịch vụ)
    const boosterRemaining = Math.max(0, boosterActualTotal - boosterPaidDeposit);

    // Trạng thái quyết toán: OWE (Cần trả thêm) | REFUND (Hoàn tiền cọc thừa / bồi thường) | SETTLED (Đủ)
    const isAlreadySettled = Boolean(order.payment?.final_paid || order.pricing?.settlement_status === 'SETTLED');
    const status = isAlreadySettled
        ? (boosterPenaltyAmount > 0 ? 'REFUND' : 'SETTLED')
        : customerRemaining > 0 
            ? 'OWE' 
            : refundAmount > 0 || boosterPenaltyAmount > 0
                ? 'REFUND' 
                : 'SETTLED';

    return {
        originalBoosterBase,
        originalCustomerTotal,
        actualBasePrice,
        eloFeeValue,
        actualOptionsFee,
        actualAdminFee,
        feeRate,
        boosterActualTotal,
        customerActualTotal,
        boosterPaidDeposit,
        customerPaidDeposit,
        depositPercent,
        customerRemaining,
        refundAmount,
        boosterPenaltyAmount,
        totalCustomerReturn,
        effectiveUnitPrice,
        boosterRemaining,
        rawGainedLp,
        effectiveCurrentLp,
        progressText,
        progressPercent,
        overTargetBilled,
        overTargetIgnored,
        maxOverTargetUnits,
        allowOverTarget,
        status,
        isLowEarnings: boosterActualTotal <= 0,
    };
  }, [details, pricing, match_history, calcMode, order.options, order.payment, order.status, order.snapshot, boosterData]);

  const isCompleted = order.status === 'COMPLETED';

  const handlePayRemaining = () => {
      if (onPayRemaining) {
          onPayRemaining(settlement.customerRemaining);
      }
  };

  const handleRefund = () => {
      if (onRefund) {
          onRefund(settlement.refundAmount);
      }
  };

  // --- Dữ liệu cho biểu đồ Sparkline ---
  const lpTrendData = useMemo(() => {
      if (!match_history || match_history.length === 0) return [];
      let cumulative = 0;
      // Bắt đầu từ 0
      const data = [0];
      match_history.forEach((m: any) => {
          cumulative += (parseInt(m.lp_change) || 0);
          data.push(cumulative);
      });
      return data;
  }, [match_history]);

  // Logic: Chỉ hiển thị quyết toán khi đã có trận đấu (để tránh hiển thị phí Streaming/Options khi chưa cày)
  const hasMatches = order.match_history && order.match_history.length > 0;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* 1. Progress Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
            
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 relative z-10">
                <TrendingUp className="w-5 h-5 text-blue-500" /> 
                Tiến độ cày {calcMode === 'BY_LP' ? (isAov ? `Số Sao (Liên Quân)` : `Điểm (${unit})`) : 'Trận (Net Wins)'}
            </h3>
            
            <div className="relative h-4 bg-zinc-800 rounded-full overflow-hidden mb-2">
                <motion.div 
                    className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-600 to-purple-600"
                    initial={{ width: 0 }}
                    animate={{ width: `${settlement.progressPercent}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                />
            </div>
            <div className="flex justify-between text-sm font-medium mb-4">
                <span className="text-zinc-400">
                  {isAov && calcMode === 'BY_LP' ? 'Đã cày thêm:' : 'Đã đạt được:'}{' '}
                  <span className={`font-bold ${settlement.rawGainedLp < 0 ? 'text-rose-400' : 'text-white'}`}>
                    {settlement.progressText}
                  </span>
                </span>
                <span className={`font-bold ${settlement.rawGainedLp < 0 ? 'text-rose-400' : 'text-blue-400'}`}>
                  {settlement.progressPercent}%
                </span>
            </div>

            {calcMode === 'BY_LP' && settlement.rawGainedLp > Math.max(1, gained_target || (target_lp - start_lp)) && (
                <div className="mb-5 flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-300 leading-relaxed">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                    <div className="space-y-1">
                        {settlement.allowOverTarget && settlement.maxOverTargetUnits > 0 ? (
                            <>
                                <div>
                                    Trận chốt cuối vượt mục tiêu{' '}
                                    <strong className="text-white">
                                        +{settlement.overTargetBilled} {unit}
                                    </strong>{' '}
                                    (nằm trong biên độ tràn 1 trận cuối tối đa{' '}
                                    <strong className="text-cyan-300">+{settlement.maxOverTargetUnits} {unit}</strong> — tính theo đúng đơn giá gốc).
                                    {settlement.overTargetIgnored > 0 && (
                                        <span className="text-amber-300">
                                            {' '}Phần vượt trần hoặc cày thêm sau khi đạt 100% (+{settlement.overTargetIgnored} {unit}) không tính phí.
                                        </span>
                                    )}
                                </div>
                                {isBooster && !isCompleted && (
                                    <div className="text-[11px] text-amber-300 font-semibold">
                                        Đã đạt 100% mục tiêu — vui lòng dừng cày và bấm &quot;Báo cáo hoàn thành&quot; (các trận đánh thêm sẽ không được tính phí).
                                    </div>
                                )}
                            </>
                        ) : (
                            <span>
                                Đã cày vượt mục tiêu{' '}
                                <strong className="text-white">
                                    +{settlement.rawGainedLp - Math.max(1, gained_target || (target_lp - start_lp))} {unit}
                                </strong>
                                . Hệ thống chỉ quyết toán tối đa đúng mốc đơn gốc (
                                <strong className="text-white">
                                    {Math.max(1, gained_target || (target_lp - start_lp))} {unit}
                                </strong>
                                ) để đảm bảo không phát sinh thêm chi phí ngoài thỏa thuận.
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* Chi tiết thông số */}
            {(() => {
                const splitRankLabel = (raw: string) => {
                    const match = raw.match(/^(.+?)\s*\(([^)]+)\)$/);
                    if (match) {
                        return { main: match[1].trim(), sub: match[2].trim() };
                    }
                    return { main: raw, sub: null as string | null };
                };

                const startRaw =
                    calcMode === 'BY_GAMES'
                        ? '0'
                        : aovSyncedMeta?.isOddStar && details?.current_rank
                          ? String(details.current_rank)
                          : `${start_lp} ${unit}`;

                const currentRaw =
                    calcMode === 'BY_GAMES'
                        ? String(
                              (match_history?.filter((m: any) => m.result === 'WIN').length || 0) -
                                  (match_history?.filter((m: any) => m.result === 'LOSS').length || 0),
                          )
                        : aovSyncedMeta?.isOddStar && details?.current_rank
                          ? (() => {
                                const gained = settlement.effectiveCurrentLp - start_lp;
                                if (gained > 0 && aovSyncedMeta.fromStep) {
                                    return calculateAovOddStarTargetRank(
                                        aovSyncedMeta.fromStep.id,
                                        start_lp,
                                        gained,
                                    ).targetStepLabel;
                                }
                                return String(details.current_rank);
                            })()
                          : `${settlement.effectiveCurrentLp} ${unit}`;

                const targetRaw =
                    calcMode === 'BY_LP'
                        ? aovSyncedMeta?.isOddStar && details?.desired_rank
                            ? String(details.desired_rank)
                            : `${target_lp} ${unit}`
                        : `${num_games} Trận`;

                const startParts = splitRankLabel(startRaw);
                const currentParts = splitRankLabel(currentRaw);
                const targetParts = splitRankLabel(targetRaw);
                const diff = settlement.effectiveCurrentLp - start_lp;

                return (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                        {/* Bắt đầu */}
                        <div className="bg-zinc-950/50 px-3.5 py-3 rounded-xl border border-zinc-800 flex sm:flex-col justify-between items-center sm:justify-center sm:text-center gap-2 sm:gap-1 min-w-0">
                            <div className="text-[11px] sm:text-[10px] text-zinc-500 uppercase font-bold tracking-wider shrink-0">
                                Bắt đầu
                            </div>
                            <div className="text-right sm:text-center min-w-0">
                                <div className="text-sm sm:text-base font-extrabold text-white leading-snug break-words">
                                    {startParts.main}
                                </div>
                                {startParts.sub && (
                                    <div className="text-xs font-semibold text-zinc-400 mt-0.5">
                                        {startParts.sub}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Hiện tại */}
                        <div className="bg-zinc-950/50 px-3.5 py-3 rounded-xl border border-blue-500/25 flex sm:flex-col justify-between items-center sm:justify-center sm:text-center gap-2 sm:gap-1 relative min-w-0">
                            <div className="text-[11px] sm:text-[10px] text-zinc-500 uppercase font-bold tracking-wider flex items-center sm:justify-center gap-1.5 shrink-0">
                                Hiện tại
                                {diff !== 0 && (
                                    <span className={`sm:hidden text-[10px] font-bold px-1.5 py-0.5 rounded-full border whitespace-nowrap ${
                                        diff > 0
                                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                            : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                                    }`}>
                                        {calcMode === 'BY_GAMES' ? 'Net' : `${diff > 0 ? '+' : ''}${diff} ${unit}`}
                                    </span>
                                )}
                            </div>
                            <div className="text-right sm:text-center min-w-0">
                                <div className="text-sm sm:text-base font-extrabold text-blue-400 leading-snug break-words">
                                    {currentParts.main}
                                </div>
                                {currentParts.sub && (
                                    <div className="text-xs font-semibold text-blue-300/80 mt-0.5">
                                        {currentParts.sub}
                                    </div>
                                )}
                            </div>
                            {diff !== 0 && (
                                <div className={`hidden sm:block absolute -top-2.5 -right-2 text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap shadow-sm ${
                                    diff > 0
                                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                        : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                                }`}>
                                    {calcMode === 'BY_GAMES' ? 'Net' : `${diff > 0 ? '+' : ''}${diff} ${unit}`}
                                </div>
                            )}
                        </div>

                        {/* Mục tiêu */}
                        <div className="bg-zinc-950/50 px-3.5 py-3 rounded-xl border border-zinc-800 flex sm:flex-col justify-between items-center sm:justify-center sm:text-center gap-2 sm:gap-1 min-w-0">
                            <div className="text-[11px] sm:text-[10px] text-zinc-500 uppercase font-bold tracking-wider shrink-0">
                                Mục tiêu
                            </div>
                            <div className="text-right sm:text-center min-w-0">
                                <div className="text-sm sm:text-base font-extrabold text-yellow-400 leading-snug break-words">
                                    {targetParts.main}
                                </div>
                                {targetParts.sub && (
                                    <div className="text-xs font-semibold text-amber-300/80 mt-0.5">
                                        {targetParts.sub}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Chi tiết lũy tiến theo mốc sao Liên Quân nếu có */}
            {isAov && Array.isArray(effectiveStarBreakdown) && effectiveStarBreakdown.length > 0 && (
                <div className="mt-4 p-3.5 rounded-xl bg-zinc-950/60 border border-amber-500/20 space-y-2">
                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                        Chi tiết đơn giá theo mốc Sao Liên Quân
                    </div>
                    <div className="space-y-1.5">
                        {effectiveStarBreakdown.map((seg: any, idx: number) => (
                            <div key={seg.tierId || idx} className="flex items-center justify-between text-xs gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    {seg.image && (
                                        <img src={seg.image} alt={seg.label} className="w-5 h-5 object-contain shrink-0" />
                                    )}
                                    <span className="text-zinc-300 truncate">
                                        {seg.label}
                                        {typeof seg.fromStar === 'number' && typeof seg.toStar === 'number'
                                            ? ` (${seg.fromStar}★ → ${seg.toStar}★)`
                                            : ''}
                                    </span>
                                </div>
                                <span className="font-mono text-cyan-400 font-bold whitespace-nowrap">
                                    {seg.stars} sao × {Number(seg.ratePerStar || seg.rate || 0).toLocaleString('vi-VN')}đ = {Number(seg.subtotal || 0).toLocaleString('vi-VN')}đ
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            {/* Sparkline Chart */}
            {hasMatches && lpTrendData.length > 1 && (
                <div className="mt-6 pt-4 border-t border-zinc-800">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Biểu đồ tích lũy {unit}</span>
                        <span className={`text-xs font-bold ${lpTrendData[lpTrendData.length - 1] >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {lpTrendData[lpTrendData.length - 1] > 0 ? '+' : ''}{lpTrendData[lpTrendData.length - 1]} {unit}
                        </span>
                    </div>
                    <SparklineChart data={lpTrendData} color={lpTrendData[lpTrendData.length - 1] >= 0 ? '#4ade80' : '#f87171'} height={50} />
                </div>
            )}
        </div>

        {/* 2. Settlement Preview (Real-time Money) */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 relative overflow-hidden">
             <div className="absolute top-0 left-0 w-32 h-32 bg-green-500/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 relative z-10">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-green-500" /> 
                    {isCompleted ? 'Quyết toán đơn hàng' : 'Tạm tính quyết toán'}
                </h3>
                {!isCompleted && (
                    <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium inline-flex items-center gap-1.5 w-fit">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                        Đang cày • Tạm tính theo tiến độ
                    </span>
                )}
            </div>
            
            <div className="space-y-3 text-sm relative z-10">
                {/* 1. Giá trị đơn gốc (Dự kiến) */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 sm:gap-0 p-3 bg-zinc-950/50 rounded-xl border border-zinc-800">
                    <span className="text-zinc-400">
                        {isBooster ? 'Doanh thu đơn gốc (Dự kiến):' : 'Giá trị đơn gốc (Dự kiến):'}
                    </span>
                    <span className={`font-mono ${hasMatches && ((isBooster && settlement.boosterActualTotal !== settlement.originalBoosterBase) || (!isBooster && settlement.customerActualTotal !== settlement.originalCustomerTotal)) ? 'text-zinc-500 line-through decoration-zinc-600' : 'text-zinc-200 font-bold'}`}>
                        {(isBooster ? settlement.originalBoosterBase : settlement.originalCustomerTotal).toLocaleString()} đ
                    </span>
                </div>

                {/* 2. Giá trị thực tế (Hiện tại) */}
                {hasMatches ? (
                    <div className="flex flex-col justify-between items-center p-3 bg-blue-900/10 rounded-xl border border-blue-500/20">
                        <span className="text-blue-200 font-medium">
                            {isBooster ? 'Thu nhập thực tế (Hiện tại):' : 'Giá trị thực tế (Hiện tại):'}
                        </span>
                        <div className="text-right group relative cursor-help">
                            <span className="text-blue-400 font-bold text-lg font-mono">
                                {(isBooster ? settlement.boosterActualTotal : settlement.customerActualTotal).toLocaleString()} đ
                            </span>
                            {/* Tooltip Breakdown */}
                            <div className="absolute bottom-full right-0 mb-2 w-72 p-3 bg-zinc-800 border border-zinc-700 rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 text-xs text-zinc-300 space-y-1">
                                <div className="font-bold text-white border-b border-zinc-700 pb-1 mb-1">Chi tiết tính toán thực tế:</div>
                                <div className="flex justify-between">
                                    <span>Giá cày (A):</span> 
                                    <span className="font-mono">{settlement.actualBasePrice.toLocaleString('vi-VN')} đ</span>
                                </div>
                                {settlement.eloFeeValue !== 0 && (
                                    <div className="flex justify-between">
                                        <span>Hệ số Elo:</span> 
                                        <span className={`font-mono ${settlement.eloFeeValue > 0 ? 'text-red-400' : 'text-green-400'}`}>
                                            {settlement.eloFeeValue > 0 ? '+' : ''}{settlement.eloFeeValue.toLocaleString('vi-VN')} đ
                                        </span>
                                    </div>
                                )}
                                {settlement.actualOptionsFee > 0 && (
                                    <div className="flex justify-between text-yellow-400">
                                        <span>Tùy chọn thêm (Options):</span> 
                                        <span className="font-mono">+{settlement.actualOptionsFee.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                )}
                                {isCustomer && (
                                    <div className="flex justify-between text-zinc-400">
                                        <span>Phí dịch vụ sàn (Admin):</span> 
                                        <span className="font-mono">+{settlement.actualAdminFee.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                )}
                                <div className="border-t border-zinc-700 pt-1 mt-1 font-bold text-right text-blue-400 font-mono">
                                    = {(isBooster ? settlement.boosterActualTotal : settlement.customerActualTotal).toLocaleString('vi-VN')} đ
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex justify-between items-center p-3 bg-zinc-950/30 rounded-xl border border-zinc-800 border-dashed">
                        <span className="text-zinc-500">{isBooster ? 'Thu nhập thực tế:' : 'Giá trị thực tế:'}</span>
                        <span className="text-zinc-500 italic">Đang chờ cập nhật trận đấu...</span>
                    </div>
                )}

                {/* 3. Cảnh báo thu nhập thấp / cày tụt điểm & bồi thường cho Booster */}
                {isBooster && hasMatches && settlement.isLowEarnings && (
                    <div className={`flex gap-3 p-3.5 rounded-xl border ${
                      settlement.boosterPenaltyAmount > 0
                        ? 'bg-rose-950/30 border-rose-500/40'
                        : 'bg-orange-900/20 border-orange-500/50'
                    }`}>
                        <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${
                          settlement.boosterPenaltyAmount > 0 ? 'text-rose-400' : 'text-orange-500'
                        }`} />
                        <div className="text-sm space-y-1.5">
                            <span className={`font-bold block ${
                              settlement.boosterPenaltyAmount > 0 ? 'text-rose-200' : 'text-orange-200'
                            }`}>
                                {settlement.boosterPenaltyAmount > 0
                                  ? 'Cảnh báo tụt điểm — Dự kiến phát sinh bồi thường!'
                                  : settlement.rawGainedLp < 0
                                    ? 'Cảnh báo đang tụt điểm!'
                                    : 'Cảnh báo thu nhập bằng 0!'}
                            </span>
                            {settlement.boosterPenaltyAmount > 0 ? (
                              <div className="text-xs text-rose-200/85 space-y-1 leading-relaxed">
                                <p>
                                  Tiến độ hiện tại đang là <b className="text-rose-300 font-mono">{settlement.rawGainedLp} {unit}</b>.
                                  {!isCompleted && ' Trong khi đơn đang cày, bạn vẫn có thể đánh gỡ lại điểm để không bị phạt.'}
                                </p>
                                <p>
                                  {isCompleted ? 'Do đơn chốt ở mức âm điểm:' : 'Nếu dừng cày / chốt đơn ở mức âm điểm:'} thu nhập thực tế = <b className="font-mono text-white">0 đ</b>, quỹ Escrow hoàn 100% cọc (<b className="font-mono text-amber-300">{settlement.customerPaidDeposit.toLocaleString('vi-VN')} đ</b>) cho khách, và hệ thống trích <b className="font-mono text-rose-300">{settlement.boosterPenaltyAmount.toLocaleString('vi-VN')} đ</b> từ ví Booster để bồi thường (<span className="font-mono">{Math.abs(settlement.rawGainedLp)} {unit} × {Math.round(settlement.effectiveUnitPrice).toLocaleString('vi-VN')} đ/{unit}</span>, trần 100% giá base, không tính Add-ons &amp; phí sàn).
                                </p>
                                <p className="text-zinc-400">
                                  Nếu số dư ví không đủ, tài khoản sẽ ghi nhận công nợ (tạm khóa rút tiền &amp; nhận đơn mới trong 7 ngày để nạp bù). Nếu tụt điểm do khách tự vào đánh, hãy mở <b>Khiếu nại (Dispute)</b> kèm ảnh lịch sử đấu để Admin đối soát miễn phạt.
                                </p>
                              </div>
                            ) : (
                              <span className="text-orange-300/85 text-xs leading-relaxed block">
                                Tiến độ chưa có điểm tăng dương nên thu nhập thực tế đang là 0 đ.
                              </span>
                            )}
                        </div>
                    </div>
                )}

                {/* 4. Tiền cọc ký quỹ Escrow (Luôn hiển thị chính xác số tiền Escrow đang giữ) */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 sm:gap-0 p-3 bg-zinc-950/50 rounded-xl border border-zinc-800">
                    <span className="text-zinc-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                        {isBooster
                            ? `Khách đã đặt cọc (Escrow giữ ${settlement.depositPercent}%):`
                            : `Tiền cọc ký quỹ (${settlement.depositPercent}% - Escrow giữ):`}
                    </span>
                    <span className="text-amber-400 font-bold font-mono">
                        {settlement.customerPaidDeposit.toLocaleString('vi-VN')} đ
                    </span>
                </div>

                <div className="border-t border-zinc-800 my-2"></div>

                {/* 5. Kết quả quyết toán: CẦN TRẢ THÊM (OWE) HOẶC DỰ KIẾN KHI CHƯA ĐÁNH */}
                {settlement.status === 'OWE' && (
                    <div className="p-3.5 sm:p-4 bg-amber-900/10 rounded-xl border border-amber-500/20 space-y-2.5">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                                <span className="text-zinc-200 font-bold text-sm sm:text-base truncate">
                                    {isCustomer 
                                        ? (isCompleted ? 'Cần thanh toán thêm:' : 'Còn phải thanh toán (Dự kiến):') 
                                        : (isBooster 
                                            ? (isCompleted ? 'Số tiền về ví còn lại:' : 'Thu nhập còn lại khi hoàn thành:') 
                                            : 'Khách cần thanh toán thêm:')}
                                </span>
                            </div>
                            
                            {isCustomer ? (
                                isCompleted ? (
                                    <button 
                                        onClick={handlePayRemaining}
                                        className="w-full sm:w-auto py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-500/20 active:scale-[0.98] cursor-pointer"
                                        title="Thanh toán ngay"
                                    >
                                        <Wallet className="w-4 h-4 shrink-0" />
                                        <span>Thanh toán {settlement.customerRemaining.toLocaleString()} đ</span>
                                    </button>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <span className="text-amber-400 font-black text-lg sm:text-xl whitespace-nowrap font-mono">
                                            {settlement.customerRemaining.toLocaleString()} đ
                                        </span>
                                        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium whitespace-nowrap">
                                            {hasMatches ? 'Tạm tính theo tiến độ' : 'Dự kiến'}
                                        </span>
                                    </div>
                                )
                            ) : (
                                <div className="flex items-center gap-2">
                                    <span className="font-black text-lg sm:text-xl whitespace-nowrap font-mono text-emerald-400">
                                        +{settlement.boosterRemaining.toLocaleString()} đ
                                    </span>
                                    {!isCompleted && (
                                        <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700 font-medium whitespace-nowrap">
                                            {hasMatches ? 'Tạm tính' : 'Dự kiến'}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Hướng dẫn thanh toán cho khách hàng */}
                        {isCustomer && !isCompleted && (
                            <div className="pt-2 border-t border-red-500/20 text-xs text-zinc-400 flex items-start gap-1.5">
                                <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                                <span>
                                    Khoản thanh toán thêm sẽ được mở sau khi Booster cày xong và bấm <b>"Báo cáo hoàn thành"</b>.
                                </span>
                            </div>
                        )}

                        {isCustomer && isCompleted && (
                            <div className="pt-2 border-t border-red-500/20 text-xs text-amber-300 flex items-start gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                                <span>
                                    Booster đã báo cáo hoàn thành đơn hàng. Vui lòng thanh toán số tiền còn lại để hoàn tất nghiệm thu.
                                </span>
                            </div>
                        )}

                        {/* Ghi chú minh bạch cho Booster */}
                        {isBooster && (
                            <div className="pt-2 border-t border-red-500/20 text-[11px] text-zinc-400 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                <span>Khách thanh toán thêm: <b className="text-white font-mono">{settlement.customerRemaining.toLocaleString()} đ</b></span>
                                <span>Phí sàn Admin: <b className="text-amber-400 font-mono">+{settlement.actualAdminFee.toLocaleString()} đ</b></span>
                            </div>
                        )}
                    </div>
                )}

                {/* 6. Kết quả quyết toán: HOÀN LẠI (REFUND) & BỒI THƯỜNG TỤT ĐIỂM */}
                {hasMatches && settlement.status === 'REFUND' && (
                    <div className="p-3.5 sm:p-4 bg-green-900/10 rounded-xl border border-green-500/30 space-y-2.5">
                        {settlement.boosterPenaltyAmount > 0 && (
                            <div className="space-y-1.5 pb-2.5 border-b border-green-500/20 text-xs">
                                <div className="flex justify-between items-center gap-2">
                                    <span className="text-zinc-300">Hoàn tiền cọc Escrow (100%):</span>
                                    <span className="font-mono font-bold text-amber-300">
                                        {settlement.refundAmount.toLocaleString('vi-VN')} đ
                                    </span>
                                </div>
                                <div className="flex justify-between items-center gap-2">
                                    <span className="text-zinc-300">
                                        Bồi thường tụt điểm (trích từ Booster • {Math.abs(settlement.rawGainedLp)} {unit}):
                                    </span>
                                    <span className={`font-mono font-bold ${isBooster ? 'text-rose-400' : 'text-emerald-400'}`}>
                                        +{settlement.boosterPenaltyAmount.toLocaleString('vi-VN')} đ
                                    </span>
                                </div>
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                                <span className="text-green-200 font-bold text-sm sm:text-base">
                                    {settlement.boosterPenaltyAmount > 0
                                      ? isCustomer
                                        ? (isCompleted ? 'Tổng hoàn cọc & bồi thường về ví:' : 'Tổng dự kiến nhận lại nếu dừng cày:')
                                        : isBooster
                                          ? (isCompleted ? 'Tổng khách nhận lại (Escrow + Bồi thường):' : 'Tổng khách dự kiến nhận lại nếu dừng cày:')
                                          : 'Tổng hoàn & bồi thường cho khách:'
                                      : isCustomer 
                                        ? (isCompleted ? 'Được hoàn lại về ví:' : 'Dự kiến được hoàn lại:') 
                                        : (isBooster 
                                            ? (isCompleted ? 'Cần hoàn lại khách:' : 'Dự kiến hoàn khách nếu dừng cày:') 
                                            : 'Hoàn lại khách:')}
                                </span>
                            </div>
                            
                            {isBooster ? (
                                isCompleted && settlement.boosterPenaltyAmount === 0 && !order.payment?.final_paid ? (
                                    <button 
                                        onClick={handleRefund}
                                        className="w-full sm:w-auto py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-900/20 active:scale-[0.98] cursor-pointer"
                                        title="Xác nhận hoàn tiền"
                                    >
                                        <RefreshCcw className="w-4 h-4 shrink-0" />
                                        <span>Xác nhận hoàn {settlement.refundAmount.toLocaleString('vi-VN')} đ</span>
                                    </button>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <span className="text-green-400 font-black text-lg sm:text-xl whitespace-nowrap font-mono">
                                            {settlement.totalCustomerReturn.toLocaleString('vi-VN')} đ
                                        </span>
                                        {!isCompleted && (
                                            <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium whitespace-nowrap">
                                                Tạm tính
                                            </span>
                                        )}
                                    </div>
                                )
                            ) : (
                                <div className="flex items-center gap-2">
                                    <span className="text-green-400 font-black text-lg sm:text-xl whitespace-nowrap font-mono">
                                        {settlement.totalCustomerReturn.toLocaleString('vi-VN')} đ
                                    </span>
                                    {!isCompleted && (
                                        <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium whitespace-nowrap">
                                            Tạm tính
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>

                        {!isCompleted && (
                            <div className="pt-2 border-t border-green-500/20 text-xs text-zinc-400 flex items-start gap-1.5">
                                <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                <span>
                                    {settlement.boosterPenaltyAmount > 0
                                      ? isBooster
                                        ? `Tiền cọc (${settlement.refundAmount.toLocaleString('vi-VN')} đ) do quỹ Escrow hoàn lại; khoản bồi thường (${settlement.boosterPenaltyAmount.toLocaleString('vi-VN')} đ) chỉ bị trừ vào ví Booster nếu đơn chốt ở mức điểm âm.`
                                        : `Bao gồm 100% tiền cọc từ quỹ Escrow (${settlement.refundAmount.toLocaleString('vi-VN')} đ) và bồi thường tụt điểm trích từ Booster (${settlement.boosterPenaltyAmount.toLocaleString('vi-VN')} đ). Khoản này chỉ chốt khi đơn kết thúc ở mức điểm âm.`
                                      : isBooster
                                        ? 'Tiền cọc thừa sẽ được hệ thống tự động hoàn lại về ví khách hàng từ quỹ Escrow khi đơn hàng kết thúc (bạn không cần tự chuyển tay).'
                                        : 'Tiền cọc thừa sẽ được hệ thống tự động hoàn lại vào ví của bạn khi đơn hàng kết thúc.'}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* 7. Kết quả quyết toán: ĐÃ ĐỦ (SETTLED) */}
                {hasMatches && settlement.status === 'SETTLED' && (
                    <div className="flex justify-between items-center p-4 bg-zinc-800 rounded-xl border border-zinc-700">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            <span className="text-zinc-200 font-bold">
                                {isBooster ? 'Đã đủ số tiền theo hợp đồng' : 'Đã thanh toán đủ'}
                            </span>
                        </div>
                        <span className="text-emerald-400 font-bold font-mono">0 đ</span>
                    </div>
                )}

                {!hasMatches && (
                    <div className="text-center py-2 text-zinc-500 text-xs italic">
                        Hệ thống sẽ tự động tính toán quyết toán sau khi có trận đấu đầu tiên.
                    </div>
                )}
            </div>

            <div className="mt-4 flex gap-2 items-start p-3 bg-zinc-950/30 rounded-lg border border-zinc-800/50">
                <Info className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
                <p className="text-xs text-zinc-400 leading-relaxed">
                    {isCompleted 
                        ? (isAov
                            ? 'Đơn hàng đã hoàn thành. Khoản quyết toán được tính toán chính xác dựa trên số Sao Liên Quân thực tế đã hoàn tất.'
                            : 'Đơn hàng đã hoàn thành. Khoản quyết toán được tính toán chính xác dựa trên dữ liệu thực tế từ Riot Games.')
                        : 'Số tiền quyết toán cuối cùng sẽ được chốt khi Booster bấm "Báo cáo hoàn thành". Trong quá trình cày, điểm số có thể thay đổi nên hệ thống chỉ hiển thị tạm tính.'}
                </p>
            </div>
        </div>
    </div>
  );
}