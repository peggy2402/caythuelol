import {
  asArray,
  asIsoDate,
  asNumber,
  asRecord,
  asString,
} from '@/core/api/types/api.types';
import type { WalletSummary, WalletTransactionItem } from '../types/wallet.types';

export function mapWalletTransaction(raw: unknown): WalletTransactionItem {
  const tx = asRecord(raw);
  return {
    id: asString(tx._id ?? tx.id),
    type: asString(tx.type, 'TRANSACTION').toUpperCase(),
    amount: asNumber(tx.amount, 0),
    status: asString(tx.status, 'SUCCESS').toUpperCase(),
    description: asString(tx.description ?? tx.note, 'Giao dịch ví LeoRank'),
    createdAt: asIsoDate(tx.createdAt),
  };
}

export function mapWalletSummary(walletRaw: unknown, txRaw: unknown): WalletSummary {
  const walletObj = asRecord(walletRaw);
  const txList = Array.isArray(txRaw)
    ? txRaw
    : asArray(asRecord(txRaw).transactions ?? asRecord(txRaw).data);

  return {
    balance: asNumber(walletObj.balance ?? walletObj.wallet_balance, 0),
    pendingBalance: asNumber(walletObj.pendingBalance ?? walletObj.pending_balance, 0),
    transactions: txList.slice(0, 30).map(mapWalletTransaction),
  };
}
