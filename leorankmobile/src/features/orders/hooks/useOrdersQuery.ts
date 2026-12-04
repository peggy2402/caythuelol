import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/core/query/query-keys';
import type { UserRole } from '@/shared/types/common.types';
import { orderService } from '../services/order.service';
import type { MobileOrder } from '../types/order.types';

export function useOrdersListQuery(role?: UserRole, enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.list(role),
    queryFn: () =>
      role === 'BOOSTER' ? orderService.listBoosterOrders() : orderService.listCustomerOrders(),
    enabled,
  });
}

export function useBoosterMarketJobsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.market(),
    queryFn: () => orderService.listBoosterMarketJobs(),
    enabled,
  });
}

export function useBoosterStatsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.boosterStats(),
    queryFn: () => orderService.getBoosterStats(),
    enabled,
  });
}

export function useClaimBoosterJobMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => orderService.claimBoosterJob(orderId),
    onSuccess: (_res, orderId) => {
      qc.setQueryData<MobileOrder[]>(queryKeys.orders.market(), (prev) =>
        prev ? prev.filter((job) => job.id !== orderId) : prev
      );
      void qc.invalidateQueries({ queryKey: queryKeys.orders.list('BOOSTER') });
    },
  });
}
