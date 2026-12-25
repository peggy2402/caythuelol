export interface AovTopBadgeOption {
  id: string;
  label: string;
  tooltip: string;
  image: string;
}

export const AOV_TOP_BADGES: AovTopBadgeOption[] = [
  {
    id: 'top-1-server',
    label: 'Top 1 Máy chủ',
    tooltip: 'Top 1 Máy chủ — Danh hiệu Thách Đấu Chiến Lực cao nhất toàn máy chủ',
    image: '/images/aov/cuc-top-tuong/top-1-server.png',
  },
  {
    id: 'top-100-server',
    label: 'Top 100 Máy chủ',
    tooltip: 'Top 100 Máy chủ — Cục Top 100 BXH Chiến Lực toàn máy chủ',
    image: '/images/aov/cuc-top-tuong/top-100-server.png',
  },
  {
    id: 'top-100-vn',
    label: 'Top 100 Việt Nam',
    tooltip: 'Top 100 Việt Nam — Cục Top 100 BXH Chiến Lực cấp Quốc gia',
    image: '/images/aov/cuc-top-tuong/top-100-vn.png',
  },
  {
    id: 'top-100-thanh-pho',
    label: 'Top 100 Thành phố',
    tooltip: 'Top 100 Thành phố — Cục Top 100 BXH Chiến Lực cấp Tỉnh / Thành phố',
    image: '/images/aov/cuc-top-tuong/top-100-thanh-pho.png',
  },
  {
    id: 'top-100-khu-vuc',
    label: 'Top 100 khu vực',
    tooltip: 'Top 100 khu vực — Cục Top 100 BXH Chiến Lực cấp Quận / Huyện / Khu vực',
    image: '/images/aov/cuc-top-tuong/top-100-khu-vuc.png',
  },
];

export function getAovTopBadgeById(id?: string): AovTopBadgeOption | undefined {
  if (!id) return undefined;
  return AOV_TOP_BADGES.find((b) => b.id === id);
}
