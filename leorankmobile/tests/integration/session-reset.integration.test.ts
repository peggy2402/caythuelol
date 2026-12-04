import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiClient } from '@/core/api/client';
import { notifySessionReset } from '@/core/auth/session-reset';
import { queryClient } from '@/core/query/query-client';
import { queryKeys } from '@/core/query/query-keys';
import { useNotificationsStore } from '@/features/notifications/stores/notification.store';
import { useOrdersStore } from '@/features/orders/stores/order.store';
import { useWalletStore } from '@/features/wallet/stores/wallet.store';

describe('Integration — 401 session reset clears QueryClient & all feature stores', () => {
  it('wipes cached queries and Zustand feature stores atomically on HTTP 401', async () => {
    // Seed state across TanStack Query cache & 3 independent feature stores
    queryClient.setQueryData(queryKeys.wallet.summary(), {
      balance: 999_000,
      pendingBalance: 50_000,
      transactions: [],
    });
    useOrdersStore.setState({
      orders: [
        {
          id: 'ord-1',
          orderCode: 'BK-001',
          gameCode: 'VALORANT',
          serviceType: 'RANK_BOOST',
          status: 'IN_PROGRESS',
          totalPrice: 400_000,
          boosterPayout: 320_000,
          currentRank: 'Diamond 1',
          targetRank: 'Ascendant 1',
          ingameName: 'Imada#0305',
          server: 'AP',
          customerName: 'user1',
          boosterName: 'booster1',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    useNotificationsStore.setState({
      notifications: [
        {
          id: 'n-1',
          title: 'Đơn mới',
          message: 'Đã có cập nhật',
          type: 'ORDER',
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      ],
    });
    useWalletStore.setState({
      wallet: { balance: 999_000, pendingBalance: 0, transactions: [] },
    });

    const client = new ApiClient({
      baseUrl: 'https://www.leorank.site',
      timeoutMs: 5000,
      getToken: async () => 'stale-jwt',
      fetchImpl: async () =>
        new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }),
    });
    client.setUnauthorizedHandler(() => {
      notifySessionReset();
    });

    await assert.rejects(
      () => client.get('/user/profile'),
      () => true
    );

    assert.equal(queryClient.getQueryData(queryKeys.wallet.summary()), undefined);
    assert.equal(useOrdersStore.getState().orders.length, 0);
    assert.equal(useNotificationsStore.getState().notifications.length, 0);
    assert.equal(useWalletStore.getState().wallet, null);
  });
});
