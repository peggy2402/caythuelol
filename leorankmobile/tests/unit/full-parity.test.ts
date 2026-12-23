import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  mapAdminBoosterApp,
  mapAdminDispute,
  mapAdminStats,
  mapAdminUser,
  mapAdminWithdrawal,
} from '@/features/admin/services/admin.service';
import {
  GAME_SERVERS,
  getDefaultUnitPriceForService,
  getRankLadderForGame,
} from '@/features/booking/constants/booking-catalog';
import { mapBoosterItem } from '@/features/booking/services/booking.service';
import { mapBoosterServiceSettings } from '@/features/booster/services/booster.service';
import {
  extractOrderIdFromLink,
  mapNotificationItem,
  resolveNotificationRoute,
} from '@/features/notifications/services/notification.mapper';
import { useNotificationsStore } from '@/features/notifications/stores/notification.store';
import {
  computeOrderProgress,
  mapMobileOrderDetail,
} from '@/features/orders/services/order.mapper';
import {
  buildSepayQrUrl,
  mapWalletSummary,
} from '@/features/wallet/services/wallet.mapper';

describe('Full Web-Parity Mobile Modules', () => {
  it('computes accurate multi-game order details and progress across service types', () => {
    const valOrder = mapMobileOrderDetail({
      _id: '6b0d2fb560ed8250afbb62e6',
      orderCode: 'BK-VAL99',
      customerId: { _id: 'cust1', username: 'player01' },
      boosterId: { _id: 'boost1', username: 'radiantAce' },
      snapshot: { gameCode: 'VALORANT' },
      serviceType: 'MATCHES',
      status: 'IN_PROGRESS',
      pricing: { total_amount: 500000, deposit_amount: 200000, deposit_percent: 40 },
      details: {
        current_rank: 'Diamond 2',
        desired_rank: 'Ascendant 1',
        match_count: 5,
        ingame_name: 'Ace#VN1',
        server: 'AP',
        account_info: { platform: 'Riot', username: 'ace_login', password: 'secret' },
      },
      options: { express: true, duo: false, streaming: true },
      match_history: [
        { match_id: 'm1', champion: 'Jett', result: 'WIN', lp_change: 24 },
        { match_id: 'm2', champion: 'Reyna', result: 'WIN', lp_change: 21 },
        { match_id: 'm3', champion: 'Clove', result: 'LOSS', lp_change: -15 },
      ],
    });

    assert.equal(valOrder.gameCode, 'VALORANT');
    assert.equal(valOrder.remainingAmount, 300000);
    assert.equal(valOrder.depositPercent, 40);
    assert.equal(valOrder.accountInfo?.username, 'ace_login');
    assert.equal(valOrder.addons.express, true);
    assert.equal(valOrder.addons.streaming, true);

    const progress = computeOrderProgress(valOrder);
    assert.equal(progress.percent, 40); // 2 wins / 5 required wins
    assert.equal(progress.winsCount, 2);
    assert.equal(progress.lossesCount, 1);
    assert.equal(progress.netPointsDelta, 30);

    const completedProgress = computeOrderProgress({
      ...valOrder,
      status: 'COMPLETED',
    });
    assert.equal(completedProgress.percent, 100);
    assert.ok(completedProgress.detailText.includes('RR'));
  });

  it('builds exact SePay VietQR URL and extracts admin & user bank info', () => {
    const qr = buildSepayQrUrl({
      bankId: 'MB',
      accountNo: '0123456789',
      amount: 200000,
      transferContent: 'ZTVIETVQ',
    });
    assert.equal(
      qr,
      'https://qr.sepay.vn/img?acc=0123456789&bank=MB&amount=200000&des=ZTVIETVQ'
    );

    const summary = mapWalletSummary({
      balance: 750000,
      pendingBalance: 120000,
      bankInfo: {
        bankId: 'MB',
        bankName: 'MB Bank',
        accountNo: '0999888777',
        accountName: 'LEORANK CO',
      },
      userBankInfo: {
        bankName: 'Vietcombank',
        accountNumber: '1012345678',
        accountHolder: 'NGUYEN VAN A',
      },
      transactions: [
        { _id: 'tx1', type: 'DEPOSIT', amount: 200000, status: 'SUCCESS', description: 'Nạp SePay' },
      ],
    });

    assert.equal(summary.balance, 750000);
    assert.equal(summary.bankInfo?.accountNo, '0999888777');
    assert.equal(summary.userBankInfo?.bankName, 'Vietcombank');
    assert.equal(summary.transactions.length, 1);
  });

  it('provides complete multi-game rank ladders and maps marketplace boosters', () => {
    assert.ok(getRankLadderForGame('LOL').length >= 20);
    assert.ok(getRankLadderForGame('VALORANT').some((s) => s.label === 'Radiant'));
    assert.ok(getRankLadderForGame('AOV').some((s) => s.label.includes('Chiến Tướng')));
    assert.ok(getRankLadderForGame('WILDRIFT').length >= 8);
    assert.ok(GAME_SERVERS.VALORANT.length > 0);
    assert.ok(getDefaultUnitPriceForService('VALORANT', 'NET_WINS') >= 40000);

    const booster = mapBoosterItem({
      _id: 'b1',
      username: 'ProRadiant',
      booster_info: {
        rating: 4.95,
        completed_orders: 88,
        isReady: true,
        main_games: ['val', 'lol'],
        peak_rank: 'Radiant #120',
      },
    });
    assert.equal(booster.username, 'ProRadiant');
    assert.equal(JSON.stringify(booster.games), JSON.stringify(['VALORANT', 'LOL']));
    assert.equal(booster.peakRank, 'Radiant #120');
  });

  it('preserves raw web pricing settings when mapping Booster Studio config', () => {
    const mapped = mapBoosterServiceSettings({
      settings: {
        selectedGames: ['LOL', 'VALORANT'],
        customServices: [
          {
            id: 's1',
            gameCode: 'val',
            serviceType: 'RANK_BOOST',
            name: 'Cày Rank Valorant',
            isActive: true,
            unitPrice: 50000,
            stepOverrides: { IRON_1: 35000 },
          },
        ],
        workingHours: { start: '19:00', end: '23:00', note: 'Ca tối' },
        coupon: { enabled: true, code: 'ACE10', discountPercent: 10 },
        extraWebSetting: 'keep-me',
      },
      profile: {
        currentRank: 'Immortal 3',
        highestRank: 'Radiant',
      },
    });

    assert.equal(JSON.stringify(mapped.selectedGames), JSON.stringify(['LOL', 'VALORANT']));
    assert.equal(mapped.customServices[0].gameCode, 'VALORANT');
    assert.equal(mapped.rawSettings.extraWebSetting, 'keep-me');
    assert.equal(mapped.coupon.code, 'ACE10');
    assert.equal(mapped.peakRank, 'Radiant');
  });

  it('maps Admin overview KPIs, disputes, withdrawals, booster apps, and users', () => {
    const stats = mapAdminStats({
      stats: {
        adminRevenue: 12500000,
        netProfitAfterTax: 9800000,
        totalEscrow: 2300000,
        totalUserBalance: 8900000,
        completedOrdersCount: 95,
        activeOrders: 12,
        pendingDisputes: 2,
        pendingWithdrawals: 3,
        totalUsers: 420,
        totalBoosters: 38,
      },
    });
    assert.equal(stats.totalRevenue, 12500000);
    assert.equal(stats.netProfit, 9800000);
    assert.equal(stats.activeEscrow, 2300000);
    assert.equal(stats.disputedOrders, 2);
    assert.equal(stats.totalBoosters, 38);

    const dispute = mapAdminDispute({
      _id: 'd1',
      orderCode: 'BK-DISP1',
      snapshot: { gameCode: 'AOV' },
      customerId: { username: 'khach1' },
      boosterId: { username: 'booster1' },
      pricing: { deposit_amount: 150000 },
      dispute: { reason: 'Tiến độ chậm', status: 'OPEN' },
    });
    assert.equal(dispute.gameCode, 'AOV');
    assert.equal(dispute.amount, 150000);

    const wd = mapAdminWithdrawal({
      _id: 'w1',
      userId: { username: 'booster1' },
      amount: 500000,
      fee: 5000,
      netAmount: 495000,
      bankInfo: { bankName: 'MB', accountNumber: '123456', accountHolder: 'TRAN B' },
      status: 'PENDING',
    });
    assert.equal(wd.netAmount, 495000);

    const app = mapAdminBoosterApp({
      _id: 'a1',
      userId: { username: 'newpro', email: 'new@leo.vn' },
      games: ['LOL', 'TFT'],
      currentRank: 'Thách Đấu',
      status: 'pending',
    });
    assert.equal(app.username, 'newpro');

    const usr = mapAdminUser({
      _id: 'u1',
      username: 'userA',
      email: 'a@leo.vn',
      role: 'CUSTOMER',
      wallet_balance: 300000,
      isBanned: false,
    });
    assert.equal(usr.walletBalance, 300000);
  });

  it('deduplicates realtime notifications and resolves role-aware deep-link routes', () => {
    useNotificationsStore.getState().reset();
    const item = mapNotificationItem({
      _id: 'notif-live-1',
      title: 'Cập nhật tiến độ',
      message: 'Booster vừa thắng 1 trận (+24 RR)',
      type: 'ORDER_UPDATE',
      variant: 'success',
      link: '/booster/my-orders/6b0d2fb560ed8250afbb62e6',
    });

    assert.equal(extractOrderIdFromLink(item.link), '6b0d2fb560ed8250afbb62e6');
    useNotificationsStore.getState().prependNotification(item);
    useNotificationsStore.getState().prependNotification({ ...item, isRead: true });
    assert.equal(useNotificationsStore.getState().notifications.length, 1);
    assert.equal(useNotificationsStore.getState().notifications[0].isRead, true);

    assert.equal(
      JSON.stringify(resolveNotificationRoute(item, 'CUSTOMER')),
      JSON.stringify({
        pathname: '/order/[id]',
        params: { id: '6b0d2fb560ed8250afbb62e6' },
      })
    );
    assert.equal(
      JSON.stringify(
        resolveNotificationRoute(
          { orderId: null, link: '/admin/withdrawals', type: 'PAYMENT' },
          'ADMIN'
        )
      ),
      JSON.stringify({ pathname: '/admin', params: { tab: 'withdrawals' } })
    );
    assert.equal(
      resolveNotificationRoute(
        { orderId: null, link: '/admin/withdrawals', type: 'PAYMENT' },
        'CUSTOMER'
      ),
      null
    );
    assert.equal(
      JSON.stringify(
        resolveNotificationRoute(
          { orderId: null, link: '/booster/jobs', type: 'ORDER_UPDATE' },
          'BOOSTER'
        )
      ),
      JSON.stringify({ pathname: '/(tabs)/orders', params: { mode: 'market' } })
    );
  });

  it('maps rich order detail: CPA pricing, booster games, transactions, SLA & non-active reopened dispute', () => {
    const mapped = mapMobileOrderDetail(
      {
        _id: 'ord-rich-1',
        orderCode: 'BK-K86QG8',
        serviceType: 'RANK_BOOST',
        status: 'IN_PROGRESS',
        snapshot: { gameCode: 'LOL', platformFeePercent: 5 },
        pricing: {
          base_price: 517750,
          platform_fee: 25888,
          total_amount: 543638,
          deposit_amount: 543638,
          deposit_percent: 100,
        },
        payment: { final_paid: true },
        details: {
          current_rank: 'Lục Bảo II',
          desired_rank: 'Lục Bảo I',
          current_lp: 6,
          server: 'VN',
          queue_type: 'SOLO_DUO',
          ingame_name: 'Chill cả ngày#2111',
          account_info: { platform: 'Riot', username: 'vietvq', password: 'pw' },
        },
        options: {
          roles: ['jungle', 'top'],
          champions: ['Anivia', 'Annie', 'Aphelios'],
          streaming: true,
          duo: true,
          schedule: true,
          scheduleDetails: {
            startDate: '2026-12-19',
            timeWindow: '19:00 - 23:00',
            timezone: 'GMT+7',
          },
        },
        dispute: {
          status: 'RESOLVED',
          resolution: 'ADMIN_RESUMED',
          reason: 'Old issue',
        },
        boosterId: {
          _id: 'b-1',
          username: 'vixir22225',
          profile: { avatar: '/default-avatar.png' },
          booster_info: { isReady: true, rating: 5, completed_orders: 1 },
        },
      },
      {
        boosterProfile: {
          displayName: 'vixir22225',
          rating: 5,
          completedOrders: 1,
          games: [
            {
              gameCode: 'LOL',
              servers: ['VN'],
              services: ['RANK_BOOST', 'NET_WINS'],
            },
          ],
        },
        transactions: [
          {
            _id: 'tx-1',
            type: 'PAYMENT_HOLD',
            amount: -543638,
            createdAt: '2026-12-19T08:05:00.000Z',
          },
        ],
      }
    );

    assert.equal(mapped.serviceAmount, 517750);
    assert.equal(mapped.platformFee, 25888);
    assert.equal(mapped.platformFeePercent, 5);
    assert.equal(mapped.isFullyPaid, true);
    assert.equal(mapped.remainingAmount, 0);
    assert.equal(mapped.dispute?.isActive, false);
    assert.equal(mapped.dispute?.isAdminResumed, true);
    assert.equal(JSON.stringify(mapped.roles), JSON.stringify(['jungle', 'top']));
    assert.equal(JSON.stringify(mapped.champions), JSON.stringify(['Anivia', 'Annie', 'Aphelios']));
    assert.equal(mapped.scheduleDetails?.timeWindow, '19:00 - 23:00');
    assert.equal(mapped.boosterDetail?.username, 'vixir22225');
    assert.equal(mapped.boosterDetail?.completedOrders, 1);
    assert.equal(mapped.boosterDetail?.games[0].services.length, 2);
    assert.equal(mapped.transactions.length, 1);
    assert.equal(mapped.transactions[0].title, 'Thanh toán đơn (Escrow)');
  });
});
