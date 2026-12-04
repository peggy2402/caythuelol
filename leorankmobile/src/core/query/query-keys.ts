import type { UserRole } from '@/shared/types/common.types';

export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    profile: () => [...queryKeys.auth.all, 'profile'] as const,
  },
  orders: {
    all: ['orders'] as const,
    list: (role?: UserRole) => [...queryKeys.orders.all, 'list', role ?? 'CUSTOMER'] as const,
    market: () => [...queryKeys.orders.all, 'market'] as const,
    detail: (orderId: string) => [...queryKeys.orders.all, 'detail', orderId] as const,
    boosterStats: () => [...queryKeys.orders.all, 'booster-stats'] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: () => [...queryKeys.notifications.all, 'list'] as const,
  },
  wallet: {
    all: ['wallet'] as const,
    summary: () => [...queryKeys.wallet.all, 'summary'] as const,
  },
} as const;
