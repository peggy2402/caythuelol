export interface LolRankTierOption {
  id: string;
  label: string;
  image: string;
  index: number;
}

export const LOL_KEO_RANK_TIERS: LolRankTierOption[] = [
  { id: 'IRON', label: 'Sắt', image: '/images/ranks/iron.png', index: 0 },
  { id: 'BRONZE', label: 'Đồng', image: '/images/ranks/bronze.png', index: 1 },
  { id: 'SILVER', label: 'Bạc', image: '/images/ranks/silver.png', index: 2 },
  { id: 'GOLD', label: 'Vàng', image: '/images/ranks/gold.png', index: 3 },
  { id: 'PLATINUM', label: 'Bạch Kim', image: '/images/ranks/platinum.png', index: 4 },
  { id: 'EMERALD', label: 'Lục Bảo', image: '/images/ranks/emerald.png', index: 5 },
  { id: 'DIAMOND', label: 'Kim Cương', image: '/images/ranks/diamond.png', index: 6 },
  { id: 'MASTER', label: 'Cao Thủ', image: '/images/ranks/master.png', index: 7 },
  { id: 'GRANDMASTER', label: 'Đại Cao Thủ', image: '/images/ranks/grandmaster.png', index: 8 },
  { id: 'CHALLENGER', label: 'Thách Đấu', image: '/images/ranks/challenger.png', index: 9 },
];

export interface LolRankTransitionDef {
  key: string;
  fromId: string;
  toId: string;
  fromLabel: string;
  toLabel: string;
  fromImage: string;
  toImage: string;
  defaultPrice: number;
}

const DEFAULT_TRANSITION_PRICES: Record<string, number> = {
  IRON_TO_BRONZE: 15000,
  BRONZE_TO_SILVER: 15000,
  SILVER_TO_GOLD: 15000,
  GOLD_TO_PLATINUM: 15000,
  PLATINUM_TO_EMERALD: 15000,
  EMERALD_TO_DIAMOND: 30000,
  DIAMOND_TO_MASTER: 60000,
  MASTER_TO_GRANDMASTER: 120000,
  GRANDMASTER_TO_CHALLENGER: 200000,
};

export const LOL_RANK_TRANSITIONS: LolRankTransitionDef[] = LOL_KEO_RANK_TIERS.slice(0, -1).map(
  (tier, idx) => {
    const nextTier = LOL_KEO_RANK_TIERS[idx + 1];
    const key = `${tier.id}_TO_${nextTier.id}`;
    return {
      key,
      fromId: tier.id,
      toId: nextTier.id,
      fromLabel: tier.label,
      toLabel: nextTier.label,
      fromImage: tier.image,
      toImage: nextTier.image,
      defaultPrice: DEFAULT_TRANSITION_PRICES[key] ?? 15000,
    };
  },
);

export function normalizeLolTierId(rawTier?: string | null): string {
  const upper = String(rawTier || '').trim().toUpperCase();
  if (!upper || upper === 'UNRANKED') return 'IRON';
  const matched = LOL_KEO_RANK_TIERS.find(
    (t) => t.id === upper || t.label.toUpperCase() === upper,
  );
  return matched ? matched.id : 'IRON';
}

export function getLolTierById(tierId?: string | null): LolRankTierOption {
  const id = normalizeLolTierId(tierId);
  return LOL_KEO_RANK_TIERS.find((t) => t.id === id) || LOL_KEO_RANK_TIERS[0];
}

export function calculateKeoRankTierPrice(
  fromTierId: string,
  toTierId: string,
  boosterTierPrices?: Record<string, number> | null,
) {
  const fromTier = getLolTierById(fromTierId);
  const toTier = getLolTierById(toTierId);

  if (toTier.index <= fromTier.index) {
    return {
      valid: false,
      fromTier,
      toTier,
      totalPrice: 0,
      steps: [] as Array<LolRankTransitionDef & { price: number }>,
    };
  }

  const steps: Array<LolRankTransitionDef & { price: number }> = [];
  let totalPrice = 0;

  for (let i = fromTier.index; i < toTier.index; i++) {
    const transition = LOL_RANK_TRANSITIONS[i];
    const configured = Number(boosterTierPrices?.[transition.key]);
    const stepPrice =
      Number.isFinite(configured) && configured > 0 ? Math.round(configured) : transition.defaultPrice;
    steps.push({ ...transition, price: stepPrice });
    totalPrice += stepPrice;
  }

  return {
    valid: true,
    fromTier,
    toTier,
    totalPrice,
    steps,
  };
}

export interface KeoRankPolicyItem {
  id: string;
  title: string;
  summary: string;
}

export const KEO_RANK_POLICIES: KeoRankPolicyItem[] = [
  {
    id: 'customer-troll',
    title: 'Khách hàng troll / AFK / cố tình phá game',
    summary:
      'Nếu Khách hàng cố tình feed, AFK, không phối hợp khiến trận thua kéo dài, Booster được quyền chụp lịch sử trận đấu / replay gửi Admin đối soát. Đơn sẽ chốt theo tiến độ thực tế hoặc hủy mà không phạt Booster.',
  },
  {
    id: 'booster-carry-loss',
    title: 'Booster đánh đúng trình độ nhưng vẫn thua trận',
    summary:
      'Booster cam kết đánh nghiêm túc 100%. Nếu đặt Theo Trận / Theo Giờ, số trận hoặc số giờ đã chơi vẫn được tính đủ. Nếu đặt Theo Rank Mục Tiêu, Booster có trách nhiệm kéo bù trận để đạt mốc Rank đã nhận (trừ trường hợp Khách phá game).',
  },
  {
    id: 'midway-stop',
    title: 'Dừng giữa chừng khi không lên được mốc Rank cao (VD: Đồng ➔ Cao Thủ)',
    summary:
      'Nếu Booster hoặc Khách muốn dừng giữa chừng (hoặc không thể lên tiếp), hệ thống quyết toán đúng các chặng Rank đã đạt thực tế (VD: đã lên tới Lục Bảo thì chỉ tính tiền từ Đồng ➔ Lục Bảo) và hoàn 100% tiền các chặng chưa đạt về tài khoản gốc của Khách.',
  },
  {
    id: 'payment-safety',
    title: 'Bảo vệ thanh toán & chống lừa đảo 100%',
    summary:
      'Mọi giao dịch thanh toán qua VietQR chính thức trên LeoRank đều được hệ thống đối soát minh bạch. Booster chỉ nhận thù lao sau khi hoàn thành cam kết và hết thời hạn kiểm tra của Khách hàng.',
  },
];
