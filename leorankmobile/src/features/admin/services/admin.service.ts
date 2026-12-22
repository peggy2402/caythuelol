import {
  apiClient,
  asArray,
  asIsoDate,
  asNumber,
  asOptionalString,
  asRecord,
  asString,
} from '@/core/api';
import { mapMobileOrder } from '@/features/orders/services/order.mapper';
import type { MobileOrder } from '@/features/orders/types/order.types';
import { normalizeGameCode } from '@/shared/constants/games';
import type {
  AdminBoosterAppItem,
  AdminDisputeItem,
  AdminOverviewStats,
  AdminUserItem,
  AdminWithdrawalItem,
} from '../types/admin.types';

export function mapAdminStats(raw: unknown): AdminOverviewStats {
  const root = asRecord(raw);
  const s = asRecord(root.stats ?? root.data ?? root);
  const orders = asRecord(s.orders);
  const users = asRecord(s.users);
  const finance = asRecord(s.finance ?? s.financials);

  return {
    totalRevenue: asNumber(
      s.adminRevenue ??
        s.grossAdminRevenue ??
        s.totalGmv ??
        s.totalRevenue ??
        finance.totalRevenue ??
        s.platformRevenue,
      0
    ),
    netProfit: asNumber(
      s.netProfitAfterTax ??
        s.netAdminRevenue ??
        s.netProfit ??
        finance.netProfit ??
        s.platformProfit,
      0
    ),
    activeEscrow: asNumber(
      s.totalEscrow ?? s.activeEscrow ?? s.escrowAmount ?? finance.activeEscrow,
      0
    ),
    totalUserBalance: asNumber(
      s.totalUserBalance ?? finance.totalUserBalance ?? s.userWalletsTotal,
      0
    ),
    totalOrders: asNumber(
      s.totalOrders ??
        orders.total ??
        asNumber(s.completedOrdersCount, 0) + asNumber(s.activeOrders, 0),
      0
    ),
    activeOrders: asNumber(s.activeOrders ?? orders.active ?? orders.inProgress, 0),
    completedOrders: asNumber(
      s.completedOrdersCount ?? s.completedOrders ?? orders.completed,
      0
    ),
    disputedOrders: asNumber(
      s.pendingDisputes ?? s.disputedOrders ?? orders.disputed ?? s.openDisputes,
      0
    ),
    pendingWithdrawals: asNumber(
      s.pendingWithdrawals ?? s.pendingWithdrawalsCount,
      0
    ),
    totalUsers: asNumber(s.totalUsers ?? users.total, 0),
    totalBoosters: asNumber(s.totalBoosters ?? users.boosters, 0),
  };
}

export function mapAdminDispute(raw: unknown): AdminDisputeItem {
  const d = asRecord(raw);
  const customer = asRecord(d.customerId ?? d.customer);
  const booster = asRecord(d.boosterId ?? d.booster);
  const dispute = asRecord(d.dispute);
  const pricing = asRecord(d.pricing);
  const details = asRecord(d.details);
  const snapshot = asRecord(d.snapshot);
  const id = asString(d._id ?? d.id);

  return {
    id,
    orderCode: asString(d.orderCode, id.slice(-6).toUpperCase()),
    gameCode: normalizeGameCode(asString(snapshot.gameCode ?? details.game, 'LOL')),
    customerName: asString(customer.username, 'Khách hàng'),
    boosterName: asString(booster.username, 'Chưa nhận'),
    amount: asNumber(pricing.deposit_amount ?? pricing.total_amount, 0),
    reason: asString(dispute.reason, 'Khiếu nại đơn hàng'),
    category: asOptionalString(dispute.category),
    status: asString(dispute.status ?? d.status, 'OPEN'),
    updatedAt: asIsoDate(d.updatedAt ?? d.createdAt),
  };
}

export function mapAdminWithdrawal(raw: unknown): AdminWithdrawalItem {
  const w = asRecord(raw);
  const user = asRecord(w.userId ?? w.user);
  const bank = asRecord(w.bankInfo);

  return {
    id: asString(w._id ?? w.id),
    username: asString(user.username ?? w.username, 'Người dùng'),
    amount: asNumber(w.amount, 0),
    fee: asNumber(w.fee, 0),
    netAmount: asNumber(w.netAmount, asNumber(w.amount, 0)),
    bankName: asString(bank.bankName, 'Ngân hàng'),
    accountNumber: asString(bank.accountNumber, '—'),
    accountHolder: asString(bank.accountHolder, '—'),
    status: asString(w.status, 'PENDING').toUpperCase(),
    createdAt: asIsoDate(w.createdAt),
  };
}

export function mapAdminBoosterApp(raw: unknown): AdminBoosterAppItem {
  const a = asRecord(raw);
  const user = asRecord(a.userId ?? a.user);
  const games = asArray(a.games ?? a.selectedGames).map((g) =>
    typeof g === 'string' ? g : asString(asRecord(g).gameCode, 'LOL')
  );

  return {
    id: asString(a._id ?? a.id),
    username: asString(user.username ?? a.username ?? a.fullName, 'Ứng viên Booster'),
    email: asString(user.email ?? a.email, '—'),
    games: games.length > 0 ? games : ['LOL'],
    currentRank: asString(a.currentRank ?? a.rank ?? a.highestRank, 'Chưa rõ'),
    status: asString(a.status, 'pending').toLowerCase(),
    createdAt: asIsoDate(a.createdAt),
  };
}

export function mapAdminUser(raw: unknown): AdminUserItem {
  const u = asRecord(raw);
  return {
    id: asString(u._id ?? u.id),
    username: asString(u.username, 'User'),
    email: asString(u.email, '—'),
    role: asString(u.role, 'CUSTOMER').toUpperCase(),
    walletBalance: asNumber(u.wallet_balance ?? u.walletBalance, 0),
    isBanned: Boolean(u.isBanned ?? u.is_banned),
    createdAt: asIsoDate(u.createdAt),
  };
}

export const adminService = {
  async getStats(): Promise<AdminOverviewStats> {
    const raw = await apiClient.get('/admin/stats');
    return mapAdminStats(raw);
  },

  async listOrders(params?: {
    status?: string;
    search?: string;
    limit?: number;
  }): Promise<MobileOrder[]> {
    const q: string[] = [`page=1`, `limit=${params?.limit ?? 30}`];
    if (params?.status && params.status !== 'ALL') {
      q.push(`status=${encodeURIComponent(params.status)}`);
    }
    if (params?.search?.trim()) {
      q.push(`search=${encodeURIComponent(params.search.trim())}`);
    }
    const raw = asRecord(await apiClient.get(`/admin/orders?${q.join('&')}`));
    const list = asArray(raw.orders ?? raw.data);
    return list.map(mapMobileOrder);
  },

  async listDisputes(): Promise<AdminDisputeItem[]> {
    const raw = asRecord(await apiClient.get('/admin/disputes'));
    const list = asArray(raw.disputes ?? raw.orders ?? raw.data);
    return list.map(mapAdminDispute);
  },

  async resolveDispute(
    orderId: string,
    decision: 'REFUND_CUSTOMER' | 'PAY_BOOSTER' | 'RESUME' | 'REJECT_DISPUTE_REQUIRE_ACTION'
  ): Promise<{ message: string }> {
    const raw = asRecord(
      await apiClient.post('/admin/disputes/resolve', { orderId, decision })
    );
    return { message: asString(raw.message, 'Đã xử lý khiếu nại thành công!') };
  },

  async listWithdrawals(status = 'PENDING'): Promise<AdminWithdrawalItem[]> {
    const q = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
    const raw = asRecord(await apiClient.get(`/admin/withdrawals${q}`));
    const list = asArray(raw.withdrawals ?? raw.data);
    return list.map(mapAdminWithdrawal);
  },

  async handleWithdrawal(
    withdrawalId: string,
    action: 'APPROVE' | 'REJECT',
    reason?: string
  ): Promise<{ message: string }> {
    const raw = asRecord(
      await apiClient.post('/admin/withdrawals/action', {
        withdrawalId,
        action,
        reason,
      })
    );
    return {
      message: asString(
        raw.message,
        action === 'APPROVE' ? 'Đã duyệt yêu cầu rút tiền!' : 'Đã từ chối yêu cầu rút tiền.'
      ),
    };
  },

  async listBoosterApplications(): Promise<AdminBoosterAppItem[]> {
    const raw = asRecord(await apiClient.get('/admin/boosters/applications'));
    const list = asArray(raw.applications ?? raw.data);
    return list.map(mapAdminBoosterApp);
  },

  async approveBoosterApplication(appId: string): Promise<{ message: string }> {
    const raw = asRecord(
      await apiClient.post(`/admin/boosters/applications/${appId}/approve`, {})
    );
    return { message: asString(raw.message, 'Đã duyệt đơn đăng ký Booster!') };
  },

  async rejectBoosterApplication(appId: string, note?: string): Promise<{ message: string }> {
    const raw = asRecord(
      await apiClient.post(`/admin/boosters/applications/${appId}/reject`, { note })
    );
    return { message: asString(raw.message, 'Đã từ chối đơn đăng ký Booster.') };
  },

  async listUsers(search?: string): Promise<AdminUserItem[]> {
    const q = search?.trim()
      ? `?page=1&limit=30&search=${encodeURIComponent(search.trim())}`
      : '?page=1&limit=30';
    const raw = asRecord(await apiClient.get(`/admin/users${q}`));
    const list = asArray(raw.users ?? raw.data);
    return list.map(mapAdminUser);
  },

  async toggleBanUser(
    userId: string,
    isBanned: boolean,
    reason?: string
  ): Promise<{ message: string }> {
    const raw = asRecord(
      await apiClient.patch(`/admin/users/${userId}/ban`, { isBanned, reason })
    );
    return {
      message: asString(
        raw.message,
        isBanned ? 'Đã khóa tài khoản người dùng.' : 'Đã mở khóa tài khoản người dùng.'
      ),
    };
  },
};
