import React from 'react';

import { useAuthStore } from '@/features/authentication';
import { BookOrderScreen } from '@/features/booking';
import { OrdersScreen } from '@/features/orders';

/**
 * Tab thứ 2 đồng bộ 1:1 với thanh điều hướng Web Mobile:
 * - Khách hàng / Admin / Staff: "Thuê ngay" -> màn hình đặt dịch vụ đa tựa game
 * - Booster: "Sàn việc" -> mở thẳng Chợ nhận đơn (Market Jobs)
 */
export default function HireOrMarketTab() {
  const role = useAuthStore((s) => s.user?.role);

  if (role === 'BOOSTER') {
    return <OrdersScreen defaultBoosterMode="market" />;
  }

  return <BookOrderScreen embeddedInTab />;
}
