export interface WalletTransactionItem {
  id: string;
  type: string;
  amount: number;
  status: string;
  description: string;
  createdAt: string;
}

export interface AdminBankInfo {
  bankId: string;
  bankName: string;
  accountNo: string;
  accountName: string;
}

export interface UserBankInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface DepositOrderResult {
  transactionId: string;
  amount: number;
  transferContent: string;
  depositCode: string;
}

export interface WalletSummary {
  balance: number;
  pendingBalance: number;
  bankInfo?: AdminBankInfo | null;
  userBankInfo?: UserBankInfo | null;
  transactions: WalletTransactionItem[];
}

