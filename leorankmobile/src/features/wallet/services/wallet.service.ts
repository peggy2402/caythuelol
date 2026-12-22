import { apiClient, asRecord, asString } from '@/core/api';
import type {
  DepositOrderResult,
  UserBankInfo,
  WalletSummary,
} from '../types/wallet.types';
import { mapWalletSummary } from './wallet.mapper';

export const walletService = {
  async getWalletSummary(): Promise<WalletSummary> {
    const [walletRes, txRes] = await Promise.all([
      apiClient.get('/wallet?page=1&limit=25').catch(() => null),
      apiClient.get('/transactions').catch(() => null),
    ]);
    return mapWalletSummary(walletRes, txRes ?? walletRes);
  },

  async createDeposit(amount: number): Promise<DepositOrderResult> {
    const raw = asRecord(await apiClient.post('/wallet', { amount }));
    const tx = asRecord(raw.transaction);
    return {
      transactionId: asString(tx._id ?? tx.id),
      amount,
      transferContent: asString(raw.transferContent, ''),
      depositCode: asString(raw.depositCode, ''),
    };
  },

  async syncSepay(): Promise<WalletSummary> {
    const raw = await apiClient.post('/wallet/sync-sepay', {});
    return mapWalletSummary(raw);
  },

  async cancelDeposit(transactionId: string): Promise<{ message: string }> {
    const raw = asRecord(await apiClient.post('/wallet/cancel', { transactionId }));
    return { message: asString(raw.message, 'Đã hủy đơn nạp tiền.') };
  },

  async requestWithdrawal(
    amount: number,
    bankInfo: UserBankInfo
  ): Promise<{ message: string }> {
    const raw = asRecord(
      await apiClient.post('/wallet/withdraw', { amount, bankInfo })
    );
    return {
      message: asString(
        raw.message,
        'Đã gửi yêu cầu rút tiền! Admin sẽ duyệt chuyển khoản trong thời gian sớm nhất.'
      ),
    };
  },

  async saveUserBankInfo(bankInfo: UserBankInfo): Promise<{ message: string }> {
    const raw = asRecord(await apiClient.post('/user/bank-info', bankInfo));
    return { message: asString(raw.message, 'Đã lưu thông tin ngân hàng mặc định!') };
  },
};

