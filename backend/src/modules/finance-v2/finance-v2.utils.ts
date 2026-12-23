export const PIT_THRESHOLD_VND = 2_000_000;
export const PIT_RATE_STANDARD = 0.1;

export interface PitBreakdown {
  grossAmount: number;
  pitTaxRate: number;
  pitTaxAmount: number;
  transferFee: number;
  netPayoutAmount: number;
}

/**
 * Tính khấu trừ thuế TNCN 10% tại nguồn theo quy định Việt Nam cho thù lao CTV/nhà thầu cá nhân
 * không có ĐKKD khi tổng chi trả >= 2.000.000 VNĐ/lần. Làm tròn chuẩn VND (CPA).
 */
export function calculatePitBreakdown(
  grossAmountRaw: number,
  transferFeeRaw = 0,
): PitBreakdown {
  const grossAmount = Math.max(0, Math.round(Number(grossAmountRaw || 0)));
  const transferFee = Math.max(0, Math.round(Number(transferFeeRaw || 0)));

  if (grossAmount <= 0) {
    return {
      grossAmount: 0,
      pitTaxRate: 0,
      pitTaxAmount: 0,
      transferFee: 0,
      netPayoutAmount: 0,
    };
  }

  const pitTaxRate = grossAmount >= PIT_THRESHOLD_VND ? PIT_RATE_STANDARD : 0;
  const pitTaxAmount = Math.round(grossAmount * pitTaxRate);
  const netPayoutAmount = Math.max(0, grossAmount - pitTaxAmount - transferFee);

  return {
    grossAmount,
    pitTaxRate,
    pitTaxAmount,
    transferFee,
    netPayoutAmount,
  };
}
