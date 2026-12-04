import { apiClient } from '@/core/api';
import type { WalletSummary } from '../types/wallet.types';
import { mapWalletSummary } from './wallet.mapper';

export const walletService = {
  async getWalletSummary(): Promise<WalletSummary> {
    const [walletRes, txRes] = await Promise.all([
      apiClient.get('/wallet').catch(() => null),
      apiClient.get('/transactions').catch(() => null),
    ]);
    return mapWalletSummary(walletRes, txRes);
  },
};
