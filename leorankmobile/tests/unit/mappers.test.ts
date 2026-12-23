import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { mapMobileUser } from '@/features/authentication/services/auth.mapper';
import { mapChatMessage } from '@/features/chat/services/chat.mapper';
import { mapNotificationItem } from '@/features/notifications/services/notification.mapper';
import { mapBoosterStats, mapMobileOrder } from '@/features/orders/services/order.mapper';
import { mapWalletSummary } from '@/features/wallet/services/wallet.mapper';
import { buildDiscordAvatarUrl, resolveAvatarUrl } from '@/shared/utils/media-url';
import { resolveVipTier } from '@/shared/utils/vip-tier';

describe('Feature DTO Mappers', () => {
  it('maps user payload with snake_case wallet fields', () => {
    const user = mapMobileUser({
      _id: 'u1',
      username: 'booster_pro',
      email: 'pro@leorankgg.vn',
      role: 'booster',
      isEmailVerified: true,
      wallet_balance: 1500000,
      pending_balance: 250000,
      profile: { avatar: 'https://cdn.leorankgg.vn/a.png' },
    });

    assert.equal(user.id, 'u1');
    assert.equal(user.role, 'BOOSTER');
    assert.equal(user.walletBalance, 1500000);
    assert.equal(user.pendingBalance, 250000);
    assert.equal(user.avatarUrl, 'https://cdn.leorankgg.vn/a.png');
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

  it('resolves relative /media, /default-avatar.png, top-level avatar, and Discord avatars cleanly', () => {
    assert.equal(resolveAvatarUrl('/default-avatar.png'), null);
    assert.equal(resolveAvatarUrl('https://www.leorankgg.vn/default-avatar.png'), null);
    assert.equal(
      resolveAvatarUrl('/media/image/upload/v1/avatar.jpg'),
      'https://res.cloudinary.com/dgepbbgpb/image/upload/v1/avatar.jpg'
    );
    assert.equal(
      resolveAvatarUrl('http://res.cloudinary.com/dgepbbgpb/avatar.png'),
      'https://res.cloudinary.com/dgepbbgpb/avatar.png'
    );
    assert.equal(
      buildDiscordAvatarUrl('123456', 'abc_hash'),
      'https://cdn.discordapp.com/avatars/123456/abc_hash.png?size=128'
    );

    const userWithRelativeMedia = mapMobileUser({
      _id: 'u9',
      username: 'vietvq',
      email: 'voviet@gmail.com',
      role: 'CUSTOMER',
      avatar: '/media/image/upload/v1/vietvq.png',
    });
    assert.equal(
      userWithRelativeMedia.avatarUrl,
      'https://res.cloudinary.com/dgepbbgpb/image/upload/v1/vietvq.png'
    );

    const userWithDiscord = mapMobileUser({
      _id: 'u10',
      username: 'discord_user',
      email: 'd@gmail.com',
      role: 'CUSTOMER',
      profile: {
        avatar: '/default-avatar.png',
        discord_oauth: { discord_user_id: '999', avatar: 'hash_xyz' },
      },
    });
    assert.equal(
      userWithDiscord.avatarUrl,
      'https://cdn.discordapp.com/avatars/999/hash_xyz.png?size=128'
    );
  });

  it('maps VIP info and resolves VIP tier discount matching Web dashboard rules', () => {
    const vipSilverUser = mapMobileUser({
      _id: 'u11',
      username: 'vietvq',
      email: 'viet@leorankgg.vn',
      role: 'CUSTOMER',
      vip_info: { is_vip: true, package_type: 'VIP Bạc' },
      total_points_earned: 200,
    });
    assert.equal(vipSilverUser.vipIsActive, true);
    assert.equal(vipSilverUser.vipTier, 'VIP Bạc');
    const silverTier = resolveVipTier(vipSilverUser, 0);
    assert.equal(silverTier.name, 'VIP Bạc');
    assert.equal(silverTier.discountLabel, '-5%');

    const diamondBySpend = resolveVipTier(
      { vipIsActive: false, vipTier: null, totalPointsEarned: 0, totalSpent: 0 },
      5_200_000
    );
    assert.equal(diamondBySpend.name, 'VIP Kim Cương');
    assert.equal(diamondBySpend.discountLabel, '-15%');

    const goldByPoints = resolveVipTier(
      { vipIsActive: false, vipTier: null, totalPointsEarned: 2100, totalSpent: 0 },
      0
    );
    assert.equal(goldByPoints.name, 'VIP Vàng');
    assert.equal(goldByPoints.discountLabel, '-10%');

    const standardMember = resolveVipTier(
      { vipIsActive: false, vipTier: null, totalPointsEarned: 0, totalSpent: 0 },
      0
    );
    assert.equal(standardMember.name, 'Thành Viên');
    assert.equal(standardMember.discountLabel, '0%');
  });
});
