import { asNumber, asOptionalString, asRecord, asString } from '@/core/api/types/api.types';
import type { UserRole } from '@/shared/types/common.types';
import type { MobileUser } from '../types/auth.types';

export function mapMobileUser(raw: unknown): MobileUser {
  const data = asRecord(raw);
  const profile = asRecord(data.profile);
  const roleRaw = asString(data.role, 'CUSTOMER').toUpperCase();
  const role: UserRole =
    roleRaw === 'BOOSTER' || roleRaw === 'STAFF' || roleRaw === 'ADMIN'
      ? roleRaw
      : 'CUSTOMER';

  return {
    id: asString(data._id ?? data.id),
    username: asString(data.username, 'Người dùng'),
    email: asString(data.email),
    role,
    isEmailVerified: Boolean(data.isEmailVerified),
    walletBalance: asNumber(data.wallet_balance ?? data.walletBalance, 0),
    pendingBalance: asNumber(data.pending_balance ?? data.pendingBalance, 0),
    avatarUrl: asOptionalString(profile.avatar ?? data.avatarUrl),
  };
}
