import { create } from 'zustand';

import { registerSessionResetListener } from '@/core/auth/session-reset';
import { toErrorMessage } from '@/core/errors';
import { logger } from '@/core/logger/logger';
import { walletService } from '../services/wallet.service';
import type { WalletSummary } from '../types/wallet.types';

interface WalletStoreState {
  wallet: WalletSummary | null;
  loading: boolean;
  error: string | null;

  refreshWallet: () => Promise<void>;
  reset: () => void;
}

const INITIAL_STATE = {
  wallet: null as WalletSummary | null,
  loading: false,
  error: null as string | null,
};

export const useWalletStore = create<WalletStoreState>((set) => ({
  ...INITIAL_STATE,

  refreshWallet: async () => {
    set({ loading: true, error: null });
    try {
      const wallet = await walletService.getWalletSummary();
      set({ wallet, loading: false });
    } catch (err) {
      const message = toErrorMessage(err, 'Không thể tải thông tin ví.');
      logger.warn('Wallet', 'Failed to refresh wallet', { message });
      set({ loading: false, error: message });
    }
  },

  reset: () => set({ ...INITIAL_STATE }),
}));

registerSessionResetListener(() => {
  useWalletStore.getState().reset();
});
