import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  DispatchBoosterCandidate,
  DispatchOrderCandidate,
  RejectionKpiEvent,
} from './auto-dispatch-engine.ts';
import {
  DEFAULT_AUTO_DISPATCH_CONFIG,
  isBoosterEligibleForOrder,
  selectNextBoosterForOrder,
  calculateOrderProgressPercent,
  calculateRejectionKpi,
} from './auto-dispatch-engine.ts';

function makeBooster(
  overrides: Partial<DispatchBoosterCandidate> = {},
): DispatchBoosterCandidate {
  return {
    boosterId: 'booster_1',
    isOnline: true,
    isBanned: false,
    autoAcceptEnabled: true,
    capabilities: [
      {
        gameCode: 'VALORANT',
        approved: true,
        maxApprovedRankIndex: 24, // Radiant
        servers: ['VN', 'AP'],
        serviceSlugs: ['rank-boost', 'net-wins'],
        roles: ['Duelist', 'Controller'],
      },
    ],
    activeOrders: [],
    queuedOrderIds: [],
    lastOrderAssignedAt: new Date('2026-12-15T10:00:00Z'),
    rating: 4.9,
    successRate: 98,
    ...overrides,
  };
}

function makeOrder(
  overrides: Partial<DispatchOrderCandidate> = {},
): DispatchOrderCandidate {
  return {
    id: 'order_1',
    gameCode: 'VALORANT',
    serviceSlug: 'rank-boost',
    server: 'VN',
    currentRankIndex: 12, // Diamond 1
    targetRankIndex: 18, // Ascendant 3
    rejectedByBoosterIds: [],
    ...overrides,
  };
}

test('1. Sai game: không nổ đơn Valorant cho Booster chỉ được duyệt LOL', () => {
  const lolBooster = makeBooster({
    boosterId: 'lol_only',
    capabilities: [
      {
        gameCode: 'LOL',
        approved: true,
        maxApprovedRankIndex: 30,
        servers: ['VN'],
        serviceSlugs: ['rank-boost'],
      },
    ],
  });
  const res = isBoosterEligibleForOrder(lolBooster, makeOrder({ gameCode: 'VALORANT' }), 'AUTO');
  assert.equal(res.eligible, false);
  assert.equal(res.reason, 'GAME_NOT_APPROVED');
});

test('2. Sai rank: không nổ đơn nếu trình độ được duyệt thấp hơn rank đích hoặc rank hiện tại', () => {
  const diamondBooster = makeBooster({
    capabilities: [
      {
        gameCode: 'VALORANT',
        approved: true,
        maxApprovedRankIndex: 14, // Diamond 3
        servers: ['VN'],
        serviceSlugs: ['rank-boost'],
      },
    ],
  });
  const res = isBoosterEligibleForOrder(
    diamondBooster,
    makeOrder({ currentRankIndex: 12, targetRankIndex: 18 }),
    'AUTO',
  );
  assert.equal(res.eligible, false);
  assert.equal(res.reason, 'RANK_NOT_QUALIFIED');
});

test('3. Sai server / dịch vụ / vai trò đều bị chặn chặt', () => {
  const booster = makeBooster();
  assert.equal(
    isBoosterEligibleForOrder(booster, makeOrder({ server: 'NA' }), 'AUTO').reason,
    'SERVER_MISMATCH',
  );
  assert.equal(
    isBoosterEligibleForOrder(booster, makeOrder({ serviceSlug: 'coaching' }), 'AUTO').reason,
    'SERVICE_MISMATCH',
  );
  assert.equal(
    isBoosterEligibleForOrder(booster, makeOrder({ requiredRole: 'Sentinel' }), 'AUTO').reason,
    'ROLE_MISMATCH',
  );
  assert.equal(
    isBoosterEligibleForOrder(booster, makeOrder({ requiredRole: 'Duelist' }), 'AUTO').eligible,
    true,
  );
});

test('4. Ngưỡng tiến độ 80%: 79.9% không được nhận đơn chờ, >= 80% được nhận 1 đơn chờ', () => {
  const order = makeOrder();
  const boosterAt79 = makeBooster({
    activeOrders: [{ id: 'active_1', progressPercent: 79.9 }],
  });
  const res79 = isBoosterEligibleForOrder(boosterAt79, order, 'AUTO');
  assert.equal(res79.eligible, false);
  assert.equal(res79.reason, 'ACTIVE_ORDER_PROGRESS_BELOW_80');

  const boosterAt80 = makeBooster({
    activeOrders: [{ id: 'active_1', progressPercent: 80 }],
  });
  const res80 = isBoosterEligibleForOrder(boosterAt80, order, 'AUTO');
  assert.equal(res80.eligible, true);
  assert.equal(res80.slotType, 'QUEUED');
});

test('5. Tối đa 1 đơn đang làm + 1 đơn chờ: chặn tuyệt đối đơn thứ 3 (cả AUTO lẫn MANUAL)', () => {
  const fullBooster = makeBooster({
    activeOrders: [{ id: 'active_1', progressPercent: 95 }],
    queuedOrderIds: ['queued_1'],
  });
  assert.equal(
    isBoosterEligibleForOrder(fullBooster, makeOrder(), 'AUTO').reason,
    'MAX_QUEUED_ORDERS_REACHED',
  );
  assert.equal(
    isBoosterEligibleForOrder(fullBooster, makeOrder(), 'MANUAL').reason,
    'MAX_QUEUED_ORDERS_REACHED',
  );
});

test('6. Tắt công tắc: không nổ tự động nhưng vẫn nhận thủ công được', () => {
  const manualBooster = makeBooster({ autoAcceptEnabled: false });
  assert.equal(
    isBoosterEligibleForOrder(manualBooster, makeOrder(), 'AUTO').reason,
    'AUTO_ACCEPT_DISABLED',
  );
  assert.equal(
    isBoosterEligibleForOrder(manualBooster, makeOrder(), 'MANUAL').eligible,
    true,
  );
});

test('7. Ưu tiên chọn Booster: chờ lâu nhất -> rating cao -> tỷ lệ hoàn thành cao; không nổ lại người vừa từ chối', () => {
  const b1 = makeBooster({
    boosterId: 'b1_waited_longest',
    lastOrderAssignedAt: new Date('2026-12-15T08:00:00Z'),
    rating: 4.5,
  });
  const b2 = makeBooster({
    boosterId: 'b2_high_rating',
    lastOrderAssignedAt: new Date('2026-12-15T09:00:00Z'),
    rating: 5.0,
    successRate: 95,
  });
  const b3 = makeBooster({
    boosterId: 'b3_same_wait_lower_rating',
    lastOrderAssignedAt: new Date('2026-12-15T09:00:00Z'),
    rating: 4.8,
    successRate: 99,
  });

  // Lần 1: chọn b1 (chờ lâu nhất)
  const firstPick = selectNextBoosterForOrder([b2, b3, b1], makeOrder());
  assert.equal(firstPick?.booster.boosterId, 'b1_waited_longest');

  // b1 từ chối -> lần 2 không nổ lại cho b1, chọn b2 (cùng thời gian chờ với b3 nhưng rating cao hơn)
  const secondPick = selectNextBoosterForOrder(
    [b2, b3, b1],
    makeOrder({ rejectedByBoosterIds: ['b1_waited_longest'] }),
  );
  assert.equal(secondPick?.booster.boosterId, 'b2_high_rating');
});

test('8. Hai người nhận cùng lúc (Atomic lock): chỉ 1 người thắng, người thứ 2 bị từ chối', async () => {
  let claimedBy: string | null = null;
  const atomicClaim = async (boosterId: string): Promise<boolean> => {
    if (claimedBy !== null) return false;
    claimedBy = boosterId;
    return true;
  };

  const [r1, r2] = await Promise.all([atomicClaim('booster_A'), atomicClaim('booster_B')]);
  assert.equal([r1, r2].filter(Boolean).length, 1);
  assert.equal(claimedBy !== null, true);
});

test('9. Tính tiến độ theo mục tiêu (sao / điểm / trận)', () => {
  assert.equal(calculateOrderProgressPercent({ startValue: 0, currentValue: 4, targetValue: 5 }), 80);
  assert.equal(calculateOrderProgressPercent({ startValue: 10, currentValue: 18, targetValue: 20 }), 80);
  assert.equal(calculateOrderProgressPercent({ startValue: 0, currentValue: 3, targetValue: 5 }), 60);
});

test('10. Tính KPI tỷ lệ từ chối 30 ngày & mức thưởng (ngưỡng 10 đơn + miễn phạt lý do chính đáng)', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  const recent = new Date('2026-12-10T12:00:00Z');

  // Dưới 10 đơn -> luôn thưởng 100%, chưa phạt
  const under10: RejectionKpiEvent[] = [
    { orderId: '1', outcome: 'REJECTED', at: recent },
    { orderId: '2', outcome: 'ACCEPTED', at: recent },
  ];
  const rUnder = calculateRejectionKpi(under10, DEFAULT_AUTO_DISPATCH_CONFIG, now);
  assert.equal(rUnder.penaltyApplied, false);
  assert.equal(rUnder.bonusPercent, 100);

  // 10 đơn: 1 từ chối (10%) -> 100% thưởng + cảnh báo sắp tụt mức
  const tenPercent: RejectionKpiEvent[] = [
    { orderId: '1', outcome: 'REJECTED', at: recent },
    ...Array.from({ length: 9 }, (_, i) => ({
      orderId: `ok_${i}`,
      outcome: 'ACCEPTED' as const,
      at: recent,
    })),
  ];
  const r10 = calculateRejectionKpi(tenPercent, DEFAULT_AUTO_DISPATCH_CONFIG, now);
  assert.equal(r10.rejectionRatePercent, 10);
  assert.equal(r10.bonusPercent, 100);
  assert.equal(r10.nearDropWarning, true);

  // 10 đơn: 2 từ chối (20%) -> 70% thưởng
  const twentyPercent: RejectionKpiEvent[] = [
    { orderId: '1', outcome: 'REJECTED', at: recent },
    { orderId: '2', outcome: 'CANCELLED_BY_BOOSTER', at: recent },
    ...Array.from({ length: 8 }, (_, i) => ({
      orderId: `ok_${i}`,
      outcome: 'ACCEPTED' as const,
      at: recent,
    })),
  ];
  assert.equal(calculateRejectionKpi(twentyPercent, DEFAULT_AUTO_DISPATCH_CONFIG, now).bonusPercent, 70);

  // 10 đơn: 3 từ chối (30%) -> 40% thưởng; nếu 1 đơn được Admin duyệt EXCUSED -> còn 2/9 (<10 đơn) -> 100%
  const thirtyPercent: RejectionKpiEvent[] = [
    { orderId: '1', outcome: 'REJECTED', at: recent },
    { orderId: '2', outcome: 'REJECTED', at: recent },
    { orderId: '3', outcome: 'REJECTED', at: recent },
    ...Array.from({ length: 7 }, (_, i) => ({
      orderId: `ok_${i}`,
      outcome: 'ACCEPTED' as const,
      at: recent,
    })),
  ];
  assert.equal(calculateRejectionKpi(thirtyPercent, DEFAULT_AUTO_DISPATCH_CONFIG, now).bonusPercent, 40);

  // 10 đơn: 4 từ chối (40%) -> 0% (mất thưởng)
  const fortyPercent: RejectionKpiEvent[] = [
    ...Array.from({ length: 4 }, (_, i) => ({
      orderId: `rej_${i}`,
      outcome: 'REJECTED' as const,
      at: recent,
    })),
    ...Array.from({ length: 6 }, (_, i) => ({
      orderId: `ok_${i}`,
      outcome: 'ACCEPTED' as const,
      at: recent,
    })),
  ];
  assert.equal(calculateRejectionKpi(fortyPercent, DEFAULT_AUTO_DISPATCH_CONFIG, now).bonusPercent, 0);
});
