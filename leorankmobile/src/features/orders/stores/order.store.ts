import { create } from 'zustand';

import { registerSessionResetListener } from '@/core/auth/session-reset';
import { toErrorMessage } from '@/core/errors';
import { logger } from '@/core/logger/logger';
import type { ActionResult, UserRole } from '@/shared/types/common.types';
import { orderService } from '../services/order.service';
import type { BoosterStatsSummary, MobileOrder } from '../types/order.types';

interface OrdersStoreState {
  orders: MobileOrder[];
  marketJobs: MobileOrder[];
  boosterStats: BoosterStatsSummary | null;
  loadingOrders: boolean;
  loadingMarket: boolean;
  claimingJobId: string | null;
  error: string | null;

  refreshOrders: (role?: UserRole) => Promise<void>;
  refreshMarketJobs: () => Promise<void>;
  claimJob: (orderId: string) => Promise<ActionResult>;
  refreshBoosterStats: () => Promise<void>;
  reset: () => void;
}

const INITIAL_STATE = {
  orders: [] as MobileOrder[],
  marketJobs: [] as MobileOrder[],
  boosterStats: null as BoosterStatsSummary | null,
  loadingOrders: false,
  loadingMarket: false,
  claimingJobId: null as string | null,
  error: null as string | null,
};

export const useOrdersStore = create<OrdersStoreState>((set, get) => ({
  ...INITIAL_STATE,

  refreshOrders: async (role) => {
    set({ loadingOrders: true, error: null });
    try {
      const orders =
        role === 'BOOSTER'
          ? await orderService.listBoosterOrders()
          : await orderService.listCustomerOrders();
      set({ orders, loadingOrders: false });
    } catch (err) {
      const message = toErrorMessage(err, 'Không thể tải danh sách đơn hàng.');
      logger.warn('Orders', 'Failed to refresh orders', { message });
      set({ loadingOrders: false, error: message });
    }
  },

  refreshMarketJobs: async () => {
    set({ loadingMarket: true, error: null });
    try {
      const marketJobs = await orderService.listBoosterMarketJobs();
      set({ marketJobs, loadingMarket: false });
    } catch (err) {
      const message = toErrorMessage(err, 'Không thể tải chợ nhận đơn.');
      logger.warn('Orders', 'Failed to refresh booster market', { message });
      set({ loadingMarket: false, error: message });
    }
  },

  claimJob: async (orderId) => {
    set({ claimingJobId: orderId });
    try {
      const res = await orderService.claimBoosterJob(orderId);
      set((state) => ({
        claimingJobId: null,
        marketJobs: state.marketJobs.filter((job) => job.id !== orderId),
      }));
      void get().refreshOrders('BOOSTER');
      return { ok: true, message: res.message };
    } catch (err) {
      set({ claimingJobId: null });
      return {
        ok: false,
        message: toErrorMessage(err, 'Không thể nhận đơn lúc này.'),
      };
    }
  },

  refreshBoosterStats: async () => {
    try {
      const boosterStats = await orderService.getBoosterStats();
      set({ boosterStats });
    } catch (err) {
      logger.debug('Orders', 'Skipped non-blocking booster stats refresh', {
        message: toErrorMessage(err),
      });
    }
  },

  reset: () => set({ ...INITIAL_STATE }),
}));

registerSessionResetListener(() => {
  useOrdersStore.getState().reset();
});
