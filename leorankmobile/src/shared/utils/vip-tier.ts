import type { MobileUser } from '@/features/authentication/types/auth.types';

export type VipTierKey = 'diamond' | 'gold' | 'silver' | 'standard';

export interface ResolvedVipTier {
  tierKey: VipTierKey;
  name: string;
  discountLabel: string;
  discountPercent: number;
  pillBg: string;
  pillBorder: string;
  pillText: string;
}

const DIAMOND_TIER: ResolvedVipTier = {
  tierKey: 'diamond',
  name: 'VIP Kim Cương',
  discountLabel: '-15%',
  discountPercent: 15,
  pillBg: 'rgba(6, 182, 212, 0.14)',
  pillBorder: 'rgba(34, 211, 238, 0.35)',
  pillText: '#67E8F9',
};

const GOLD_TIER: ResolvedVipTier = {
  tierKey: 'gold',
  name: 'VIP Vàng',
  discountLabel: '-10%',
  discountPercent: 10,
  pillBg: 'rgba(245, 158, 11, 0.14)',
  pillBorder: 'rgba(251, 191, 36, 0.35)',
  pillText: '#FCD34D',
};

const SILVER_TIER: ResolvedVipTier = {
  tierKey: 'silver',
  name: 'VIP Bạc',
  discountLabel: '-5%',
  discountPercent: 5,
  pillBg: 'rgba(255, 255, 255, 0.08)',
  pillBorder: 'rgba(255, 255, 255, 0.16)',
  pillText: '#E2E8F0',
};

const STANDARD_TIER: ResolvedVipTier = {
  tierKey: 'standard',
  name: 'Thành Viên',
  discountLabel: '0%',
  discountPercent: 0,
  pillBg: 'rgba(255, 255, 255, 0.06)',
  pillBorder: 'rgba(255, 255, 255, 0.12)',
  pillText: '#A1A1AA',
};

/**
 * Chuẩn hóa hạng VIP khớp 100% logic Web `src/app/(dashboard)/dashboard/page.tsx`:
 * 1. Ưu tiên gói VIP active (`vip_info.is_vip` & `package_type` / `vip_tier`).
 * 2. Fallback theo điểm tích lũy / tổng chi tiêu hoàn thành (`500` / `2000` / `5000`).
 */
export function resolveVipTier(
  user: Pick<MobileUser, 'vipIsActive' | 'vipTier' | 'totalPointsEarned' | 'totalSpent'> | null | undefined,
  completedOrdersSpent = 0
): ResolvedVipTier {
  const pkg = String(user?.vipTier || '').toUpperCase().trim();
  if (user?.vipIsActive && pkg) {
    if (pkg.includes('KIM CƯƠNG') || pkg.includes('DIAMOND')) return DIAMOND_TIER;
    if (pkg.includes('VÀNG') || pkg.includes('GOLD')) return GOLD_TIER;
    if (pkg.includes('BẠC') || pkg.includes('SILVER')) return SILVER_TIER;
  }

  const spentBase = Math.max(completedOrdersSpent, user?.totalSpent ?? 0);
  const effectivePoints = Math.max(spentBase / 1000, user?.totalPointsEarned ?? 0);

  if (effectivePoints >= 5000) return DIAMOND_TIER;
  if (effectivePoints >= 2000) return GOLD_TIER;
  if (effectivePoints >= 500) return SILVER_TIER;
  return STANDARD_TIER;
}
