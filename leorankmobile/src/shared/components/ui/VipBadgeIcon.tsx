import React, { memo } from 'react';
import { Image } from 'expo-image';

import type { UserRole } from '@/shared/types/common.types';
import type { VipTierKey } from '@/shared/utils/vip-tier';

const BADGE_SOURCES = {
  diamond: require('../../../../assets/badges/vip-diamond.png'),
  gold: require('../../../../assets/badges/vip-gold.png'),
  silver: require('../../../../assets/badges/vip-silver.png'),
  standard: require('../../../../assets/badges/customer.png'),
  booster: require('../../../../assets/badges/booster.png'),
  admin: require('../../../../assets/badges/admin.png'),
  staff: require('../../../../assets/badges/staff.png'),
} as const;

export interface VipBadgeIconProps {
  role?: UserRole | string | null;
  tierKey?: VipTierKey;
  size?: number;
}

export const VipBadgeIcon = memo(function VipBadgeIcon({
  role,
  tierKey = 'standard',
  size = 20,
}: VipBadgeIconProps) {
  const normalizedRole = String(role || 'CUSTOMER').toUpperCase();
  const source =
    normalizedRole === 'ADMIN'
      ? BADGE_SOURCES.admin
      : normalizedRole === 'STAFF'
        ? BADGE_SOURCES.staff
        : normalizedRole === 'BOOSTER'
          ? BADGE_SOURCES.booster
          : BADGE_SOURCES[tierKey];

  return (
    <Image
      source={source}
      contentFit="contain"
      style={{ width: size, height: size }}
    />
  );
});
