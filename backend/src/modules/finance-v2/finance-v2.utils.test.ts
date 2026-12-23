import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePitBreakdown,
  PIT_THRESHOLD_VND,
  PIT_RATE_STANDARD,
} from './finance-v2.utils.ts';

test('calculatePitBreakdown: dưới ngưỡng 2.000.000đ không khấu trừ TNCN', () => {
  const res = calculatePitBreakdown(1_999_999, 5_000);
  assert.equal(res.grossAmount, 1_999_999);
  assert.equal(res.pitTaxRate, 0);
  assert.equal(res.pitTaxAmount, 0);
  assert.equal(res.transferFee, 5_000);
  assert.equal(res.netPayoutAmount, 1_994_999);
});

test('calculatePitBreakdown: từ 2.000.000đ trở lên khấu trừ đúng 10% TNCN', () => {
  const res = calculatePitBreakdown(PIT_THRESHOLD_VND, 0);
  assert.equal(res.grossAmount, 2_000_000);
  assert.equal(res.pitTaxRate, PIT_RATE_STANDARD);
  assert.equal(res.pitTaxAmount, 200_000);
  assert.equal(res.netPayoutAmount, 1_800_000);
});

test('calculatePitBreakdown: làm tròn chuẩn VND khi có số lẻ', () => {
  const res = calculatePitBreakdown(2_555_555, 5_000);
  assert.equal(res.pitTaxAmount, 255_556);
  assert.equal(res.netPayoutAmount, 2_555_555 - 255_556 - 5_000);
});

test('calculatePitBreakdown: xử lý số âm hoặc 0 an toàn', () => {
  const res = calculatePitBreakdown(-50_000, 5_000);
  assert.deepEqual(res, {
    grossAmount: 0,
    pitTaxRate: 0,
    pitTaxAmount: 0,
    transferFee: 0,
    netPayoutAmount: 0,
  });
});
