export interface AovTopBadgeInfo {
  id: string;
  label: string;
  image: string;
}

export const AOV_TOP_BADGES_MAP: Record<string, AovTopBadgeInfo> = {
  'top-1-server': {
    id: 'top-1-server',
    label: 'Top 1 Máy chủ',
    image: '/images/aov/cuc-top-tuong/top-1-server.png',
  },
  'top-100-server': {
    id: 'top-100-server',
    label: 'Top 100 Máy chủ',
    image: '/images/aov/cuc-top-tuong/top-100-server.png',
  },
  'top-100-vn': {
    id: 'top-100-vn',
    label: 'Top 100 Việt Nam',
    image: '/images/aov/cuc-top-tuong/top-100-vn.png',
  },
  'top-100-thanh-pho': {
    id: 'top-100-thanh-pho',
    label: 'Top 100 Thành phố',
    image: '/images/aov/cuc-top-tuong/top-100-thanh-pho.png',
  },
  'top-100-khu-vuc': {
    id: 'top-100-khu-vuc',
    label: 'Top 100 khu vực',
    image: '/images/aov/cuc-top-tuong/top-100-khu-vuc.png',
  },
};
