import { create } from 'zustand';

import { mobileApi } from '@/services/api';
import type {
  BoosterStatsSummary,
  MobileOrder,
  NotificationItem,
  UserRole,
  WalletSummary,
} from '@/types/models';

interface AppDataState {
  orders: MobileOrder[];
  marketJobs: MobileOrder[];
  notifications: NotificationItem[];
  wallet: WalletSummary | null;
  boosterStats: BoosterStatsSummary | null;

  loadingOrders: boolean;
  loadingMarket: boolean;
  loadingNotifications: boolean;
  loadingWallet: boolean;
  claimingJobId: string | null;

  refreshOrders: (role?: UserRole) => Promise<void>;
  refreshMarketJobs: () => Promise<void>;
  claimJob: (orderId: string) => Promise<{ ok: boolean; message: string }>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshWallet: () => Promise<void>;
  refreshBoosterStats: () => Promise<void>;
  resetAll: () => void;
}

export const useAppDataStore = create<AppDataState>((set, get) => ({
  orders: [],
  marketJobs: [],
  notifications: [],
  wallet: null,
  boosterStats: null,

  loadingOrders: false,
  loadingMarket: false,
  loadingNotifications: false,
  loadingWallet: false,
  claimingJobId: null,

  refreshOrders: async (role) => {
    set({ loadingOrders: true });
    try {
      const orders =
        role === 'BOOSTER'
          ? await mobileApi.listBoosterOrders()
          : await mobileApi.listCustomerOrders();
      set({ orders, loadingOrders: false });
    } catch {
      set({ loadingOrders: false });
    }
  },

  refreshMarketJobs: async () => {
    set({ loadingMarket: true });
    try {
      const marketJobs = await mobileApi.listBoosterMarketJobs();
      set({ marketJobs, loadingMarket: false });
    } catch {
      set({ loadingMarket: false });
    }
  },

  claimJob: async (orderId) => {
    set({ claimingJobId: orderId });
    try {
      const res = await mobileApi.claimBoosterJob(orderId);
      set((state) => ({
        claimingJobId: null,
        marketJobs: state.marketJobs.filter((j) => j.id !== orderId),
      }));
      void get().refreshOrders('BOOSTER');
      return { ok: true, message: res.message };
    } catch (err) {
      set({ claimingJobId: null });
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Không thể nhận đơn lúc này.',
      };
    }
  },

  refreshNotifications: async () => {
    set({ loadingNotifications: true });
    try {
      const notifications = await mobileApi.listNotifications();
      set({ notifications, loadingNotifications: false });
    } catch {
      set({ loadingNotifications: false });
    }
  },

  markNotificationRead: async (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    }));
    try {
      await mobileApi.markNotificationRead(id);
    } catch {
      // Optimistic state kept
    }
  },

  markAllNotificationsRead: async () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    try {
      await mobileApi.markAllNotificationsRead();
    } catch {
      // Optimistic state kept
    }
  },

  refreshWallet: async () => {
    set({ loadingWallet: true });
    try {
      const wallet = await mobileApi.getWalletSummary();
      set({ wallet, loadingWallet: false });
    } catch {
      set({ loadingWallet: false });
    }
  },

  refreshBoosterStats: async () => {
    try {
      const boosterStats = await mobileApi.getBoosterStats();
      set({ boosterStats });
    } catch {
      // Non-blocking
    }
  },

  resetAll: () =>
    set({
      orders: [],
      marketJobs: [],
      notifications: [],
      wallet: null,
      boosterStats: null,
      loadingOrders: false,
      loadingMarket: false,
      loadingNotifications: false,
      loadingWallet: false,
      claimingJobId: null,
    }),
}));
