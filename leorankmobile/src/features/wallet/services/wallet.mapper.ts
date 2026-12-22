import { asArray, asIsoDate, asNumber, asRecord, asString } from '@/core/api/types/api.types';
import type {
  AdminBankInfo,
  UserBankInfo,
  WalletSummary,
  WalletTransactionItem,
} from '../types/wallet.types';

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

export function buildSepayQrUrl(input: {
  bankId: string;
  accountNo: string;
  amount: number;
  transferContent: string;
}): string {
  const acc = encodeURIComponent(input.accountNo.trim());
  const bank = encodeURIComponent(input.bankId.trim() || 'MB');
  const amt = Math.max(10000, Math.round(input.amount));
  const des = encodeURIComponent(input.transferContent.trim());
  return `https://qr.sepay.vn/img?acc=${acc}&bank=${bank}&amount=${amt}&des=${des}`;
}

export function mapWalletSummary(walletRaw: unknown, txRaw?: unknown): WalletSummary {
  const walletObj = asRecord(walletRaw);
  const rawTxSource = txRaw ?? walletObj.transactions;
  const txList = Array.isArray(rawTxSource)
    ? rawTxSource
    : asArray(asRecord(rawTxSource).transactions ?? asRecord(rawTxSource).data ?? walletObj.transactions);

  const rawBank = asRecord(walletObj.bankInfo);
  const accountNo = asString(rawBank.accountNo ?? rawBank.accountNumber, '');
  const bankInfo: AdminBankInfo | null = accountNo
    ? {
        bankId: asString(rawBank.bankId ?? rawBank.bankName, 'MB'),
        bankName: asString(rawBank.bankName ?? rawBank.bankId, 'MB Bank'),
        accountNo,
        accountName: asString(rawBank.accountName ?? rawBank.accountHolder, 'LEORANK'),
      }
    : null;

  const rawUserBank = asRecord(walletObj.userBankInfo);
  const userAcc = asString(rawUserBank.accountNumber ?? rawUserBank.accountNo, '');
  const userBankInfo: UserBankInfo | null = userAcc
    ? {
        bankName: asString(rawUserBank.bankName, ''),
        accountNumber: userAcc,
        accountHolder: asString(rawUserBank.accountHolder ?? rawUserBank.accountName, ''),
      }
    : null;

  return {
    balance: asNumber(walletObj.balance ?? walletObj.wallet_balance, 0),
    pendingBalance: asNumber(walletObj.pendingBalance ?? walletObj.pending_balance, 0),
    bankInfo,
    userBankInfo,
    transactions: txList.slice(0, 30).map(mapWalletTransaction),
  };
}

