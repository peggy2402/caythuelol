import { asNumber, asOptionalString, asRecord, asString } from '@/core/api/types/api.types';
import type { UserRole } from '@/shared/types/common.types';
import { buildDiscordAvatarUrl, resolveAvatarUrl } from '@/shared/utils/media-url';
import type { MobileUser } from '../types/auth.types';

export function mapMobileUser(raw: unknown): MobileUser {
  const data = asRecord(raw);
  const profile = asRecord(data.profile);
  const boosterProfile = asRecord(data.booster_profile ?? data.boosterProfile);
  const discordOauth = asRecord(profile.discord_oauth);
  const vipInfo = asRecord(data.vip_info ?? data.vipInfo);
  const roleRaw = asString(data.role, 'CUSTOMER').toUpperCase();
  const role: UserRole =
    roleRaw === 'BOOSTER' || roleRaw === 'STAFF' || roleRaw === 'ADMIN' ? roleRaw : 'CUSTOMER';

  const rawAvatar = asOptionalString(
    profile.avatar ??
      data.avatar ??
      data.avatarUrl ??
      boosterProfile.avatar
  );
  const resolvedAvatar =
    resolveAvatarUrl(rawAvatar) ??
    buildDiscordAvatarUrl(
      asOptionalString(discordOauth.discord_user_id),
      asOptionalString(discordOauth.avatar)
    );

  const vipPackageType = asOptionalString(
    vipInfo.package_type ?? vipInfo.packageType ?? data.vip_tier ?? data.vipTier
  );
  const vipIsActive = Boolean(
    vipInfo.is_vip ??
      vipInfo.isVip ??
      (vipPackageType && vipPackageType.toUpperCase() !== 'NONE' && vipPackageType.toUpperCase() !== 'STANDARD')
  );

  return {
    id: asString(data._id ?? data.id),
    username: asString(data.username, 'Người dùng'),
    email: asString(data.email),
    role,
    isEmailVerified: Boolean(data.isEmailVerified),
    walletBalance: asNumber(data.wallet_balance ?? data.walletBalance, 0),
    pendingBalance: asNumber(data.pending_balance ?? data.pendingBalance, 0),
    avatarUrl: resolvedAvatar,
    vipTier: vipPackageType,
    vipIsActive,
    totalPointsEarned: asNumber(data.total_points_earned ?? data.totalPointsEarned, 0),
    totalSpent: asNumber(data.total_spent ?? data.totalSpent, 0),
  };
}

