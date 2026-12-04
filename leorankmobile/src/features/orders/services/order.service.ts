import { apiClient, asArray, asRecord, asString } from '@/core/api';
import type { BoosterStatsSummary, MobileOrder } from '../types/order.types';
import { mapBoosterStats, mapMobileOrder } from './order.mapper';

function extractOrderList(payload: unknown): MobileOrder[] {
  if (Array.isArray(payload)) {
    return payload.map(mapMobileOrder);
  }
  const obj = asRecord(payload);
  const list = asArray(obj.orders ?? obj.jobs ?? obj.data);
  return list.map(mapMobileOrder);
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

  async listBoosterMarketJobs(): Promise<MobileOrder[]> {
    const res = await apiClient.get('/boosters/market');
    return extractOrderList(res);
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
};
