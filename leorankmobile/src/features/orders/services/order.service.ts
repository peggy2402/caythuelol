import { apiClient, asArray, asRecord, asString } from '@/core/api';
import type {
  BoosterStatsSummary,
  MobileOrder,
  MobileOrderDetail,
} from '../types/order.types';
import { mapBoosterStats, mapMobileOrder, mapMobileOrderDetail } from './order.mapper';

function extractOrderList(payload: unknown): MobileOrder[] {
  if (Array.isArray(payload)) {
    return payload.map(mapMobileOrder);
  }
  const obj = asRecord(payload);
  const list = asArray(obj.orders ?? obj.jobs ?? obj.data);
  return list.map(mapMobileOrder);
}

export interface AddOrderMatchPayload {
  champion: string;
  result: 'WIN' | 'LOSS';
  lp_change: number;
  mode?: string;
  reason?: string;
  riotMatchId?: string;
}

export interface UpdateOrderDetailsPayload {
  current_rank?: string;
  current_lp?: number;
  ingame_name?: string;
  note?: string;
}

export interface UpdateOrderAccountPayload {
  username: string;
  password: string;
  platform?: string;
  server?: string;
  ingame_name?: string;
}

export interface GroupedMarketJobs {
  directRequests: MobileOrder[];
  publicJobs: MobileOrder[];
}

export const orderService = {
  async listCustomerOrders(): Promise<MobileOrder[]> {
    const res = await apiClient.get('/orders');
    return extractOrderList(res);
  },

  async listBoosterOrders(): Promise<MobileOrder[]> {
    const res = await apiClient.get('/boosters/my-orders');
    return extractOrderList(res);
  },

  async listAdminOrders(limit = 30): Promise<MobileOrder[]> {
    const res = await apiClient.get(`/admin/orders?page=1&limit=${limit}`);
    return extractOrderList(res);
  },

  async listBoosterMarketJobs(): Promise<MobileOrder[]> {
    const grouped = await this.listBoosterMarketGrouped();
    return [...grouped.directRequests, ...grouped.publicJobs];
  },

  async listBoosterMarketGrouped(): Promise<GroupedMarketJobs> {
    const raw = await apiClient.get('/boosters/market');
    const obj = asRecord(raw);
    const directRequests = asArray(obj.directRequests).map((item) => ({
      ...mapMobileOrder(item),
      isDirectOrder: true,
    }));
    const publicJobs = asArray(obj.publicJobs ?? obj.orders ?? obj.jobs ?? obj.data).map(
      (item) => ({
        ...mapMobileOrder(item),
        isDirectOrder: false,
      })
    );
    return { directRequests, publicJobs };
  },

  async claimBoosterJob(orderId: string): Promise<{ message: string }> {
    const res = asRecord(await apiClient.post(`/boosters/jobs/${orderId}/claim`));
    return { message: asString(res.message, 'Nhận đơn thành công!') };
  },

  async getBoosterStats(): Promise<BoosterStatsSummary> {
    const res = await apiClient.get('/boosters/stats');
    return mapBoosterStats(res);
  },

  async getOrderDetail(orderId: string): Promise<MobileOrder> {
    const res = asRecord(await apiClient.get(`/orders/${orderId}`));
    return mapMobileOrder(res.order ?? res.data ?? res);
  },

  async getOrderDetailFull(orderId: string): Promise<MobileOrderDetail> {
    const res = asRecord(await apiClient.get(`/orders/${orderId}`));
    const rawOrder = asRecord(res.order ?? res.data ?? res);
    const resolvedOrderId = asString(rawOrder._id ?? rawOrder.id, orderId);

    let transactions: unknown[] = [];
    if (resolvedOrderId) {
      try {
        const txRes = asRecord(
          await apiClient.get(`/transactions?orderId=${encodeURIComponent(resolvedOrderId)}`)
        );
        transactions = asArray(txRes.transactions ?? txRes.data);
      } catch {
        transactions = [];
      }
    }

    return mapMobileOrderDetail(rawOrder, {
      boosterProfile: res.boosterProfile,
      transactions,
    });
  },

  async updateOrderStatus(orderId: string, status: 'IN_PROGRESS'): Promise<{ message: string }> {
    const res = asRecord(await apiClient.patch(`/orders/${orderId}/status`, { status }));
    return { message: asString(res.message, 'Đã cập nhật trạng thái đơn hàng!') };
  },

  async updateOrderDetails(
    orderId: string,
    payload: UpdateOrderDetailsPayload
  ): Promise<{ message: string }> {
    const res = asRecord(await apiClient.patch(`/orders/${orderId}/details`, payload));
    return { message: asString(res.message, 'Đã cập nhật tiến độ đơn hàng!') };
  },

  async addOrderMatch(
    orderId: string,
    payload: AddOrderMatchPayload
  ): Promise<{ message: string }> {
    const res = asRecord(await apiClient.post(`/orders/${orderId}/matches`, payload));
    return { message: asString(res.message, 'Đã ghi nhận trận đấu vào tiến độ!') };
  },

  async deleteOrderMatch(orderId: string, matchId: string): Promise<{ message: string }> {
    const res = asRecord(
      await apiClient.delete(`/orders/${orderId}/matches?matchId=${encodeURIComponent(matchId)}`)
    );
    return { message: asString(res.message, 'Đã xóa trận đấu khỏi lịch sử!') };
  },

  async completeOrder(
    orderId: string,
    body?: { actualLP?: number; actualRank?: string; note?: string }
  ): Promise<{ message: string }> {
    const res = asRecord(await apiClient.post(`/orders/${orderId}/complete`, body ?? {}));
    return { message: asString(res.message, 'Đã báo cáo hoàn thành đơn hàng!') };
  },

  async respondDirectOrder(
    orderId: string,
    action: 'approve' | 'reject',
    reason?: string
  ): Promise<{ message: string }> {
    const res = asRecord(
      await apiClient.post(`/orders/${orderId}/respond`, { action, reason })
    );
    return {
      message: asString(
        res.message,
        action === 'approve' ? 'Đã nhận đơn chỉ định!' : 'Đã từ chối đơn chỉ định.'
      ),
    };
  },

  async handoverOrder(
    orderId: string,
    reason: string,
    currentProgress?: string
  ): Promise<{ message: string }> {
    const res = asRecord(
      await apiClient.post(`/orders/${orderId}/handover`, { reason, currentProgress })
    );
    return { message: asString(res.message, 'Đã chuyển giao đơn lên sàn việc làm!') };
  },

  async cancelOrder(orderId: string, reason?: string): Promise<{ message: string }> {
    const res = asRecord(await apiClient.post(`/orders/${orderId}/cancel`, { reason }));
    return { message: asString(res.message, 'Đã hủy đơn hàng và hoàn tiền vào ví!') };
  },

  async updateOrderAccount(
    orderId: string,
    payload: UpdateOrderAccountPayload
  ): Promise<{ message: string }> {
    const res = asRecord(await apiClient.patch(`/orders/${orderId}/account`, payload));
    return { message: asString(res.message, 'Đã cập nhật thông tin tài khoản game!') };
  },

  async payRemaining(orderId: string): Promise<{ message: string }> {
    const res = asRecord(await apiClient.post(`/orders/${orderId}/pay-remaining`));
    return { message: asString(res.message, 'Đã thanh toán phần còn lại thành công!') };
  },

  async createDispute(
    orderId: string,
    reason: string,
    category?: string
  ): Promise<{ message: string }> {
    const res = asRecord(
      await apiClient.post(`/orders/${orderId}/dispute`, { reason, category })
    );
    return { message: asString(res.message, 'Đã gửi khiếu nại lên Quản trị viên!') };
  },

  async withdrawDispute(orderId: string): Promise<{ message: string }> {
    const res = asRecord(await apiClient.post(`/orders/${orderId}/withdraw-dispute`));
    return { message: asString(res.message, 'Đã rút khiếu nại, đơn hàng tiếp tục xử lý!') };
  },

  async rateOrder(
    orderId: string,
    stars: number,
    comment?: string
  ): Promise<{ message: string }> {
    const res = asRecord(
      await apiClient.post(`/orders/${orderId}/rate`, { stars, comment })
    );
    return { message: asString(res.message, 'Cảm ơn bạn đã đánh giá Booster!') };
  },

  async adminSettleOrder(orderId: string): Promise<{ message: string }> {
    const res = asRecord(await apiClient.post(`/orders/${orderId}/settle`, {}));
    return { message: asString(res.message, 'Đã tất toán đơn hàng!') };
  },

  async adminRefundOrder(orderId: string): Promise<{ message: string }> {
    const res = asRecord(await apiClient.post(`/orders/${orderId}/refund`));
    return { message: asString(res.message, 'Đã hoàn tiền cho khách hàng!') };
  },

  async adminResolveDispute(
    orderId: string,
    decision: 'REFUND_CUSTOMER' | 'PAY_BOOSTER' | 'RESUME' | 'REJECT_DISPUTE_REQUIRE_ACTION'
  ): Promise<{ message: string }> {
    const res = asRecord(
      await apiClient.post('/admin/disputes/resolve', { orderId, decision })
    );
    return { message: asString(res.message, 'Đã xử lý khiếu nại thành công!') };
  },
};

