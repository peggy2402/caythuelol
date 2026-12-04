import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/query/query-keys';
import { walletService } from '../services/wallet.service';

export function useWalletSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.wallet.summary(),
    queryFn: () => walletService.getWalletSummary(),
    enabled,
  });
}
