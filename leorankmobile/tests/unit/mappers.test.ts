import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { mapMobileUser } from '@/features/authentication/services/auth.mapper';
import { mapChatMessage } from '@/features/chat/services/chat.mapper';
import { mapNotificationItem } from '@/features/notifications/services/notification.mapper';
import { mapBoosterStats, mapMobileOrder } from '@/features/orders/services/order.mapper';
import { mapWalletSummary } from '@/features/wallet/services/wallet.mapper';

describe('Feature DTO Mappers', () => {
  it('maps user payload with snake_case wallet fields', () => {
    const user = mapMobileUser({
      _id: 'u1',
      username: 'booster_pro',
      email: 'pro@leorank.site',
      role: 'booster',
      isEmailVerified: true,
      wallet_balance: 1500000,
      pending_balance: 250000,
      profile: { avatar: 'https://cdn.leorank.site/a.png' },
    });

    assert.equal(user.id, 'u1');
    assert.equal(user.role, 'BOOSTER');
    assert.equal(user.walletBalance, 1500000);
    assert.equal(user.pendingBalance, 250000);
    assert.equal(user.avatarUrl, 'https://cdn.leorank.site/a.png');
  });

  it('maps multi-game order DTOs cleanly', () => {
    const order = mapMobileOrder({
      _id: '6b0d2fb560ed8250afbb62e6',
      orderCode: 'BK-VAL01',
      snapshot: { gameCode: 'val' },
      serviceType: 'RANK_BOOST',
      status: 'IN_PROGRESS',
      pricing: { total_amount: 450000, booster_earnings: 360000 },
      details: {
        current_rank: 'Diamond 2',
        desired_rank: 'Ascendant 1',
        ingame_name: 'Imada#0305',
        server: 'AP',
      },
    });

    assert.equal(order.gameCode, 'VALORANT');
    assert.equal(order.totalPrice, 450000);
    assert.equal(order.boosterPayout, 360000);
    assert.equal(order.currentRank, 'Diamond 2');
    assert.equal(order.targetRank, 'Ascendant 1');
  });

  it('maps booster stats, chat messages, notifications, and wallet summaries', () => {
    const stats = mapBoosterStats({
      stats: {
        totalOrders: 12,
        inProgressOrders: 2,
        completedOrders: 10,
        earnings: 5000000,
        rating: 4.9,
      },
    });
    assert.equal(stats.activeOrders, 2);
    assert.equal(stats.totalEarnings, 5000000);

    const msg = mapChatMessage(
      {
        _id: 'm1',
        senderId: { _id: 'u2', username: 'KhachHang', role: 'CUSTOMER' },
        content: 'Bắt đầu đánh chưa bạn?',
        type: 'text',
      },
      'order-99'
    );
    assert.equal(msg.orderId, 'order-99');
    assert.equal(msg.senderId, 'u2');
    assert.equal(msg.type, 'TEXT');

    const notif = mapNotificationItem({
      _id: 'n1',
      title: 'Đơn mới',
      message: 'Đơn đã được nhận',
      link: '/orders/6b0d2fb560ed8250afbb62e6',
      isRead: false,
    });
    assert.equal(notif.orderId, '6b0d2fb560ed8250afbb62e6');

    const wallet = mapWalletSummary(
      { wallet_balance: 500000, pending_balance: 100000 },
      { transactions: [{ _id: 't1', type: 'deposit', amount: 500000, note: 'Nạp QR' }] }
    );
    assert.equal(wallet.balance, 500000);
    assert.equal(wallet.transactions.length, 1);
    assert.equal(wallet.transactions[0].type, 'DEPOSIT');
  });
});
