import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { orderService } from '@/features/orders/services/order.service';
import { useOrdersStore } from '@/features/orders/stores/order.store';
import type { MobileOrder } from '@/features/orders/types/order.types';

const SAMPLE_JOB: MobileOrder = {
  id: 'job-123',
  orderCode: 'BK-JOB1',
  gameCode: 'LOL',
  serviceType: 'RANK_BOOST',
  status: 'PAID',
  totalPrice: 500_000,
  boosterPayout: 400_000,
  currentRank: 'Vàng IV',
  targetRank: 'Lục Bảo IV',
  ingameName: 'Player#VN2',
  server: 'VN',
  customerName: 'khach1',
  boosterName: null,
  createdAt: new Date().toISOString(),
};

describe('Integration — Orders Store Booster Claim Flow', () => {
  it('removes claimed job from marketJobs and returns success message', async () => {
    const origClaim = orderService.claimBoosterJob;
    const origListBooster = orderService.listBoosterOrders;

    orderService.claimBoosterJob = async () => ({ message: 'Nhận đơn thành công!' });
    orderService.listBoosterOrders = async () => [{ ...SAMPLE_JOB, status: 'IN_PROGRESS' }];

    try {
      useOrdersStore.setState({ marketJobs: [SAMPLE_JOB], orders: [], claimingJobId: null });
      const res = await useOrdersStore.getState().claimJob(SAMPLE_JOB.id);

      assert.equal(res.ok, true);
      assert.equal(res.message, 'Nhận đơn thành công!');
      assert.equal(useOrdersStore.getState().marketJobs.length, 0);
      assert.equal(useOrdersStore.getState().claimingJobId, null);
    } finally {
      orderService.claimBoosterJob = origClaim;
      orderService.listBoosterOrders = origListBooster;
    }
  });

  it('keeps market job intact and clears loading lock when backend rejects claim', async () => {
    const origClaim = orderService.claimBoosterJob;
    orderService.claimBoosterJob = async () => {
      throw new Error('Đơn hàng đã có Booster khác nhận.');
    };

    try {
      useOrdersStore.setState({ marketJobs: [SAMPLE_JOB], claimingJobId: null });
      const res = await useOrdersStore.getState().claimJob(SAMPLE_JOB.id);

      assert.equal(res.ok, false);
      assert.equal(res.message, 'Đơn hàng đã có Booster khác nhận.');
      assert.equal(useOrdersStore.getState().marketJobs.length, 1);
      assert.equal(useOrdersStore.getState().claimingJobId, null);
    } finally {
      orderService.claimBoosterJob = origClaim;
    }
  });
});
