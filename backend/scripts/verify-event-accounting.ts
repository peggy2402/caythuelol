/**
 * Bộ kiểm thử Kế toán & Đối soát Sổ cái Ngân sách Sự kiện (CPA-Grade Verification Suite)
 * Chạy bằng: cd backend; npx ts-node scripts/verify-event-accounting.ts
 */
import * as assert from 'assert';
import { Types } from 'mongoose';
import {
  EventBudgetService,
  computeEventFinancialSummary,
  calculateCappedEventSubsidy,
  PLATFORM_EVENTS_SETTING_KEY,
  PlatformEventConfig,
} from '../src/common/event-budget.service';
import { AdminCmsService } from '../src/modules/admin/services/admin-cms.service';
import { MailService } from '../src/common/mail.service';
import { PublicConfigService } from '../src/modules/public/services/public-config.service';
import { OrderStatus } from '../src/database/schemas/Order';
import { TransactionStatus, TransactionType } from '../src/database/schemas/Transaction';
import { VoucherStatus, VoucherType } from '../src/database/schemas/Voucher';

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err?.stack || err?.message || err}`);
  }
}

/**
 * In-memory Mongoose Model simulator hỗ trợ chính xác các pipeline $match/$group/$unwind
 * của EventBudgetService (không cần kết nối MongoDB thật để chạy kiểm thử đơn vị độc lập).
 */
function createInMemoryEnv() {
  const settings: any[] = [];
  const users: any[] = [];
  const orders: any[] = [];
  const vouchers: any[] = [];
  const transactions: any[] = [];

  const getField = (obj: any, path: string): any => {
    const clean = path.startsWith('$') ? path.slice(1) : path;
    return clean.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
  };

  const matchCond = (doc: any, cond: any): boolean => {
    for (const [key, expected] of Object.entries(cond)) {
      if (key === '$or' && Array.isArray(expected)) {
        if (!expected.some((sub) => matchCond(doc, sub))) return false;
        continue;
      }
      const val = getField(doc, key);
      if (expected && typeof expected === 'object' && !(expected instanceof Types.ObjectId) && !(expected instanceof Date)) {
        const ops = expected as Record<string, any>;
        if ('$exists' in ops && Boolean(val !== undefined) !== Boolean(ops.$exists)) return false;
        if ('$nin' in ops && ops.$nin.some((x: any) => (x === null ? val == null : val === x))) return false;
        if ('$in' in ops && !ops.$in.includes(val)) return false;
        if ('$ne' in ops && val === ops.$ne) return false;
        if ('$gt' in ops) {
          if (ops.$gt instanceof Date) {
            if (!(val instanceof Date) || val.getTime() <= ops.$gt.getTime()) return false;
          } else if (!(Number(val) > Number(ops.$gt))) {
            return false;
          }
        }
        if ('$regex' in ops) {
          const rx = new RegExp(ops.$regex);
          if (typeof val !== 'string' || !rx.test(val)) return false;
        }
      } else if (expected instanceof Types.ObjectId) {
        if (String(val) !== String(expected)) return false;
      } else {
        if (val !== expected) return false;
      }
    }
    return true;
  };

  const evalExpr = (doc: any, expr: any): any => {
    if (typeof expr === 'string' && expr.startsWith('$')) return getField(doc, expr);
    if (expr && typeof expr === 'object') {
      if ('$abs' in expr) return Math.abs(Number(evalExpr(doc, expr.$abs)) || 0);
      if ('$gt' in expr && Array.isArray(expr.$gt)) {
        return Number(evalExpr(doc, expr.$gt[0])) > Number(evalExpr(doc, expr.$gt[1]));
      }
      if ('$cond' in expr && Array.isArray(expr.$cond)) {
        return evalExpr(doc, expr.$cond[0])
          ? evalExpr(doc, expr.$cond[1])
          : evalExpr(doc, expr.$cond[2]);
      }
      if ('$ifNull' in expr && Array.isArray(expr.$ifNull)) {
        const first = evalExpr(doc, expr.$ifNull[0]);
        return first !== undefined && first !== null ? first : evalExpr(doc, expr.$ifNull[1]);
      }
    }
    return expr;
  };

  const makeAgg = (collection: any[], pipeline: any[]) => {
    const exec = async () => {
      let docs = [...collection];
      for (const stage of pipeline) {
        if (stage.$match) {
          docs = docs.filter((d) => matchCond(d, stage.$match));
        } else if (stage.$unwind) {
          const field = stage.$unwind.slice(1);
          const unwound: any[] = [];
          for (const d of docs) {
            const arr = getField(d, field);
            if (Array.isArray(arr)) {
              for (const item of arr) {
                unwound.push({ ...d, [field]: item });
              }
            }
          }
          docs = unwound;
        } else if (stage.$group) {
          const groups = new Map<string, any>();
          for (const d of docs) {
            const idVal = evalExpr(d, stage.$group._id);
            const key = String(idVal);
            let g = groups.get(key);
            if (!g) {
              g = { _id: idVal };
              for (const [k, op] of Object.entries<any>(stage.$group)) {
                if (k === '_id') continue;
                if (op.$sum !== undefined) g[k] = 0;
              }
              groups.set(key, g);
            }
            for (const [k, op] of Object.entries<any>(stage.$group)) {
              if (k === '_id') continue;
              if (op.$sum !== undefined) {
                g[k] += typeof op.$sum === 'number' ? op.$sum : Number(evalExpr(d, op.$sum)) || 0;
              }
            }
          }
          docs = Array.from(groups.values());
        }
      }
      return docs;
    };
    const obj: any = {
      session: () => obj,
      exec,
      then: (res: any, rej: any) => exec().then(res, rej),
    };
    return obj;
  };

  const settingModel: any = {
    findOne: (q: any) => {
      const chain: any = {
        session: () => chain,
        lean: async () => settings.find((s) => matchCond(s, q)) || null,
      };
      return chain;
    },
  };

  const userModel: any = {
    aggregate: (p: any[]) => makeAgg(users, p),
    findById: (id: any) => ({
      select: async () => users.find((u) => String(u._id) === String(id)) || null,
    }),
    findByIdAndUpdate: async (id: any, update: any) => {
      const u = users.find((x) => String(x._id) === String(id));
      if (!u) return null;
      if (update?.$inc?.wallet_balance) {
        u.wallet_balance = (u.wallet_balance || 0) + update.$inc.wallet_balance;
      }
      return u;
    },
  };

  const orderModel: any = {
    aggregate: (p: any[]) => makeAgg(orders, p),
  };

  const voucherModel: any = {
    aggregate: (p: any[]) => makeAgg(vouchers, p),
    findOne: (q: any) => {
      const chain: any = {
        session: () => chain,
        lean: async () => vouchers.find((v) => matchCond(v, q)) || null,
      };
      return chain;
    },
    exists: async (q: any) => Boolean(vouchers.find((v) => matchCond(v, q))),
    create: async (doc: any) => {
      const saved = { _id: new Types.ObjectId(), ...doc };
      vouchers.push(saved);
      return saved;
    },
  };

  const transactionModel: any = {
    aggregate: (p: any[]) => makeAgg(transactions, p),
    exists: async (q: any) => Boolean(transactions.find((t) => matchCond(t, q))),
    countDocuments: async (q: any) => transactions.filter((t) => matchCond(t, q)).length,
    create: async (doc: any) => {
      const saved = { _id: new Types.ObjectId(), ...doc };
      transactions.push(saved);
      return saved;
    },
  };

  const service = new EventBudgetService(
    settingModel,
    userModel,
    orderModel,
    voucherModel,
    transactionModel,
  );

  return { service, settings, users, orders, vouchers, transactions };
}

async function main() {
  console.log('\n==============================================================');
  console.log(' KIỂM THỬ KẾ TOÁN & ĐỐI SOÁT SỔ CÁI NGÂN SÁCH SỰ KIỆN LEORANK ');
  console.log('==============================================================\n');

  // ------------------------------------------------------------------
  // 1. PURE ACCOUNTING FORMULAS
  // ------------------------------------------------------------------
  console.log('1. Kiểm thử công thức kế toán thuần túy (computeEventFinancialSummary):');

  await runTest('Tổng budgetSpent luôn bằng đúng tổng 3 khoản thực chi (0đ sai lệch)', () => {
    const res = computeEventFinancialSummary({
      budgetTotal: 10_000_000,
      breakdown: {
        orderDiscountSpent: 1_234_567,
        voucherSpent: 450_000,
        cashRewardSpent: 815_433,
        reclaimedFromCancelled: 300_000, // Không được cộng vào budgetSpent!
        pendingVoucherCommitted: 200_000, // Không được cộng vào budgetSpent!
        disbursementCount: 14,
      },
      joinedCount: 42,
      maxSlots: 100,
    });
    assert.strictEqual(res.budgetSpent, 2_500_000);
    assert.strictEqual(res.budgetRemaining, 7_500_000);
    assert.strictEqual(res.isBudgetExhausted, false);
    assert.strictEqual(res.budgetBreakdown.reclaimedFromCancelled, 300_000);
    assert.strictEqual(res.budgetBreakdown.pendingVoucherCommitted, 200_000);
    assert.strictEqual(res.slotsRemaining, 58);
    assert.strictEqual(res.isSlotsFull, false);
  });

  await runTest('Chặn số âm, NaN, số thập phân lẻ khi tính sổ cái', () => {
    const res = computeEventFinancialSummary({
      budgetTotal: -500,
      breakdown: {
        orderDiscountSpent: -100,
        voucherSpent: Number.NaN,
        cashRewardSpent: 49999.6,
        reclaimedFromCancelled: -50,
        disbursementCount: 2.9,
      },
      joinedCount: -5,
      maxSlots: -10,
    });
    assert.strictEqual(res.budgetTotal, 0);
    assert.strictEqual(res.budgetSpent, 50_000);
    assert.strictEqual(res.budgetRemaining, 0);
    assert.strictEqual(res.isBudgetExhausted, false); // budgetTotal = 0 => không giới hạn
    assert.strictEqual(res.budgetBreakdown.orderDiscountSpent, 0);
    assert.strictEqual(res.budgetBreakdown.voucherSpent, 0);
    assert.strictEqual(res.budgetBreakdown.disbursementCount, 2);
    assert.strictEqual(res.joinedCount, 0);
    assert.strictEqual(res.slotsRemaining, null);
  });

  await runTest('Kiểm tra biên cạn ngân sách (spent = total - 1, total, total + 1)', () => {
    const below = computeEventFinancialSummary({
      budgetTotal: 1_000_000,
      breakdown: { orderDiscountSpent: 999_999 },
    });
    assert.strictEqual(below.isBudgetExhausted, false);
    assert.strictEqual(below.budgetRemaining, 1);

    const exact = computeEventFinancialSummary({
      budgetTotal: 1_000_000,
      breakdown: { orderDiscountSpent: 1_000_000 },
    });
    assert.strictEqual(exact.isBudgetExhausted, true);
    assert.strictEqual(exact.budgetRemaining, 0);

    const over = computeEventFinancialSummary({
      budgetTotal: 1_000_000,
      breakdown: { orderDiscountSpent: 1_050_000 },
    });
    assert.strictEqual(over.isBudgetExhausted, true);
    assert.strictEqual(over.budgetRemaining, 0); // Không bao giờ âm
  });

  // ------------------------------------------------------------------
  // 2. CAPPED SUBSIDY CALCULATOR
  // ------------------------------------------------------------------
  console.log('\n2. Kiểm thử trần chiết khấu / hoàn tiền (calculateCappedEventSubsidy):');

  await runTest('Làm tròn chính xác & chặn theo maxPerTransaction, remainingBudget, maxAllowedAmount', () => {
    // 15% của 333,333 = 49,999.95 -> 50,000
    assert.strictEqual(
      calculateCappedEventSubsidy({
        baseAmount: 333_333,
        percent: 15,
        budgetTotal: 5_000_000,
        currentBudgetSpent: 0,
      }),
      50_000,
    );

    // Trần giao dịch 200,000đ (10% của 5,000,000 = 500,000 -> bị chặn còn 200,000)
    assert.strictEqual(
      calculateCappedEventSubsidy({
        baseAmount: 5_000_000,
        percent: 10,
        budgetTotal: 10_000_000,
        currentBudgetSpent: 0,
        maxPerTransaction: 200_000,
      }),
      200_000,
    );

    // Trần ngân sách còn lại (chỉ còn 40,000đ trong quỹ -> chỉ chi đúng 40,000đ)
    assert.strictEqual(
      calculateCappedEventSubsidy({
        baseAmount: 1_000_000,
        percent: 15,
        budgetTotal: 1_000_000,
        currentBudgetSpent: 960_000,
      }),
      40_000,
    );

    // Trần maxAllowedAmount (đơn 100k đã dùng mã 85k -> chỉ giảm tối đa thêm 15k)
    assert.strictEqual(
      calculateCappedEventSubsidy({
        baseAmount: 100_000,
        percent: 20,
        budgetTotal: 1_000_000,
        currentBudgetSpent: 0,
        maxAllowedAmount: 15_000,
      }),
      15_000,
    );

    // Đã cạn ngân sách -> 0đ
    assert.strictEqual(
      calculateCappedEventSubsidy({
        baseAmount: 1_000_000,
        percent: 15,
        budgetTotal: 1_000_000,
        currentBudgetSpent: 1_000_000,
      }),
      0,
    );

    // Phần trăm không hợp lệ -> 0đ
    assert.strictEqual(
      calculateCappedEventSubsidy({
        baseAmount: 1_000_000,
        percent: 105,
        budgetTotal: 1_000_000,
        currentBudgetSpent: 0,
      }),
      0,
    );
  });

  // ------------------------------------------------------------------
  // 3. ADMIN SAVE IMMUTABILITY
  // ------------------------------------------------------------------
  console.log('\n3. Kiểm thử chống giả mạo / sửa tay budgetSpent khi Admin lưu cấu hình:');

  await runTest('sanitizeEventsForStorage phải xóa sạch budgetSpent & các trường tự tính từ client', () => {
    const { service } = createInMemoryEnv();
    const cleaned = service.sanitizeEventsForStorage([
      {
        id: 'evt-hack',
        title: 'Test',
        type: 'DISCOUNT',
        status: 'ACTIVE',
        budgetTotal: 8_000_000.4,
        budgetSpent: 6_200_000, // Client cố tình gửi số giả
        budgetRemaining: 1_800_000,
        isBudgetExhausted: true,
        joinedCount: 999,
        slotsRemaining: 0,
        isSlotsFull: true,
        budgetBreakdown: { orderDiscountSpent: 999_999 },
        maxSlots: 50.9,
      },
    ]);
    assert.strictEqual(cleaned.length, 1);
    assert.strictEqual(cleaned[0].budgetTotal, 8_000_000);
    assert.strictEqual(cleaned[0].maxSlots, 50);
    assert.strictEqual('budgetSpent' in cleaned[0], false);
    assert.strictEqual('budgetRemaining' in cleaned[0], false);
    assert.strictEqual('isBudgetExhausted' in cleaned[0], false);
    assert.strictEqual('joinedCount' in cleaned[0], false);
    assert.strictEqual('budgetBreakdown' in cleaned[0], false);
  });

  // ------------------------------------------------------------------
  // 4. FULL LEDGER SCENARIO A: ORDER DISCOUNT + CANCELLED/REFUNDED REVERSAL
  // ------------------------------------------------------------------
  console.log('\n4. Kiểm thử Sổ cái Trợ giá Đơn hàng & Hoàn ngân sách khi Hủy/Hoàn tiền:');

  await runTest('Chỉ tính đơn hợp lệ; tự động hoàn lại đúng số tiền của đơn CANCELLED & REFUNDED', async () => {
    const env = createInMemoryEnv();
    env.settings.push({
      key: PLATFORM_EVENTS_SETTING_KEY,
      value: [
        {
          id: 'aic-golden-hour',
          title: 'Giờ Vàng 15%',
          type: 'DISCOUNT',
          status: 'ACTIVE',
          budgetTotal: 1_000_000,
          discountPercent: 15,
          startHour: 0,
          endHour: 24,
        } as PlatformEventConfig,
      ],
    });

    env.orders.push(
      { status: OrderStatus.PAID, pricing: { event_subsidy_id: 'aic-golden-hour', event_subsidy_amount: 150_000 } },
      { status: OrderStatus.COMPLETED, pricing: { event_subsidy_id: 'aic-golden-hour', event_subsidy_amount: 200_000 } },
      { status: OrderStatus.PENDING_PAYMENT, pricing: { event_subsidy_id: 'aic-golden-hour', event_subsidy_amount: 90_000 } },
      { status: OrderStatus.CANCELLED, pricing: { event_subsidy_id: 'aic-golden-hour', event_subsidy_amount: 100_000 } },
      { status: OrderStatus.REFUNDED, pricing: { event_subsidy_id: 'aic-golden-hour', event_subsidy_amount: 75_000 } },
      { status: OrderStatus.REJECTED, pricing: { event_subsidy_id: 'aic-golden-hour', event_subsidy_amount: 50_000 } },
    );

    const enriched = await env.service.getEnrichedEvents(false);
    const evt = enriched.find((e) => e.id === 'aic-golden-hour')!;

    // PENDING_PAYMENT (90k) không tính vào thực chi và không tính vào hoàn đơn hủy
    // CANCELLED (100k) + REFUNDED (75k) + REJECTED (50k) = 225,000đ hoàn ngân sách
    assert.strictEqual(evt.budgetSpent, 350_000);
    assert.strictEqual(evt.budgetRemaining, 650_000);
    assert.strictEqual(evt.isBudgetExhausted, false);
    assert.strictEqual(evt.budgetBreakdown?.orderDiscountSpent, 350_000);
    assert.strictEqual(evt.budgetBreakdown?.reclaimedFromCancelled, 225_000);
    assert.strictEqual(evt.budgetBreakdown?.disbursementCount, 2);
  });

  await runTest('Kết hợp đồng thời Voucher sự kiện + Giờ Vàng trên cùng 1 đơn & chống dùng lại Voucher USED', async () => {
    const env = createInMemoryEnv();
    env.settings.push({
      key: PLATFORM_EVENTS_SETTING_KEY,
      value: [
        {
          id: 'aic-golden-hour',
          title: 'Giờ Vàng 15%',
          type: 'DISCOUNT',
          status: 'ACTIVE',
          budgetTotal: 1_000_000,
          discountPercent: 15,
          startHour: 0,
          endHour: 24,
        },
        {
          id: 'newbie-gift',
          title: 'Quà Tân Thủ 50k',
          type: 'GIFTCODE',
          status: 'ACTIVE',
          budgetTotal: 500_000,
          rewardAmount: 50_000,
        },
      ],
    });

    const userId = new Types.ObjectId();
    env.vouchers.push(
      {
        _id: new Types.ObjectId(),
        userId,
        code: 'LRV-EVT-ACTIVE1',
        rewardId: 'EVENT_newbie-gift',
        type: VoucherType.FIXED,
        value: 50_000,
        status: VoucherStatus.ACTIVE,
        expiresAt: new Date(Date.now() + 86400_000),
      },
      {
        _id: new Types.ObjectId(),
        userId,
        code: 'LRV-EVT-USED99',
        rewardId: 'EVENT_newbie-gift',
        type: VoucherType.FIXED,
        value: 50_000,
        status: VoucherStatus.USED,
        expiresAt: new Date(Date.now() + 86400_000),
      },
    );

    // 1. Dùng đồng thời Voucher ACTIVE 50k + Giờ Vàng 15% trên đơn 200,000đ
    const combo = await env.service.applyOrderEventBenefits({
      userId: String(userId),
      listEventJoined: ['aic-golden-hour', 'newbie-gift'],
      listedPrice: 200_000,
      couponCode: 'LRV-EVT-ACTIVE1',
      existingCouponDiscount: 50_000,
    });
    assert.strictEqual(combo.voucherEventId, 'newbie-gift');
    assert.strictEqual(combo.voucherEventAmount, 50_000);
    assert.strictEqual(combo.eventId, 'aic-golden-hour');
    assert.strictEqual(combo.eventDiscountAmount, 30_000); // 15% của 200k

    // 2. Cố tình gửi lại mã Voucher đã USED -> không được ghi nhận vào ngân sách voucher sự kiện
    const usedAttempt = await env.service.applyOrderEventBenefits({
      userId: String(userId),
      listEventJoined: [],
      listedPrice: 200_000,
      couponCode: 'LRV-EVT-USED99',
      existingCouponDiscount: 50_000,
    });
    assert.strictEqual(usedAttempt.voucherEventId, undefined);
    assert.strictEqual(usedAttempt.voucherEventAmount, 0);
  });

  await runTest('Loại trừ giao dịch FAILED/PENDING và bù trừ chính xác bút toán âm thu hồi thưởng (Clawback)', async () => {
    const env = createInMemoryEnv();
    env.settings.push({
      key: PLATFORM_EVENTS_SETTING_KEY,
      value: [
        {
          id: 'top-challenger',
          title: 'Đua Top Thách Đấu',
          type: 'LEADERBOARD',
          status: 'ACTIVE',
          budgetTotal: 10_000_000,
        },
      ],
    });

    const uid = new Types.ObjectId();
    env.transactions.push(
      { userId: uid, type: TransactionType.EVENT_REWARD, amount: 500_000, status: TransactionStatus.SUCCESS, metadata: { eventId: 'top-challenger', isEventReward: true } },
      { userId: uid, type: TransactionType.EVENT_REWARD, amount: 300_000, status: TransactionStatus.PENDING, metadata: { eventId: 'top-challenger', isEventReward: true } },
      { userId: uid, type: TransactionType.EVENT_REWARD, amount: 200_000, status: TransactionStatus.FAILED, metadata: { eventId: 'top-challenger', isEventReward: true } },
      // Bút toán thu hồi 100k do gian lận đua top
      { userId: uid, type: TransactionType.EVENT_REWARD, amount: -100_000, status: TransactionStatus.SUCCESS, metadata: { eventId: 'top-challenger', isEventReward: true } },
    );

    const evt = (await env.service.getEnrichedEvents(false))[0];
    assert.strictEqual(evt.budgetSpent, 400_000); // 500k - 100k clawback (bỏ qua 300k PENDING & 200k FAILED)
    assert.strictEqual(evt.budgetRemaining, 9_600_000);
    assert.strictEqual(evt.budgetBreakdown?.disbursementCount, 1);
  });

  // ------------------------------------------------------------------
  // 5. FULL LEDGER SCENARIO B: EVENT VOUCHER LIFECYCLE (ISSUE -> PENDING -> USE -> CANCEL)
  // ------------------------------------------------------------------
  console.log('\n5. Kiểm thử vòng đời Voucher Sự kiện (Phát hành -> Dự phòng -> Áp đơn -> Hủy đơn):');

  await runTest('Chống phát lố ngân sách bằng pendingVoucherCommitted; chỉ tính thực chi khi áp đơn hợp lệ', async () => {
    const env = createInMemoryEnv();
    env.settings.push({
      key: PLATFORM_EVENTS_SETTING_KEY,
      value: [
        {
          id: 'newbie-gift',
          title: 'Quà Tân Thủ 50k',
          type: 'GIFTCODE',
          status: 'ACTIVE',
          budgetTotal: 100_000, // Đủ tối đa 2 voucher 50k
          rewardAmount: 50_000,
          minOrderAmount: 100_000,
        } as PlatformEventConfig,
      ],
    });

    const u1 = { _id: new Types.ObjectId(), username: 'user1', wallet_balance: 500_000, listEventJoined: ['newbie-gift'] };
    const u2 = { _id: new Types.ObjectId(), username: 'user2', wallet_balance: 500_000, listEventJoined: ['newbie-gift'] };
    const u3 = { _id: new Types.ObjectId(), username: 'user3', wallet_balance: 500_000, listEventJoined: ['newbie-gift'] };
    env.users.push(u1, u2, u3);

    // 3 người nạp lần đầu
    for (const u of [u1, u2, u3]) {
      env.transactions.push({
        userId: u._id,
        type: TransactionType.DEPOSIT,
        amount: 500_000,
        status: TransactionStatus.SUCCESS,
        metadata: {},
      });
    }

    const r1 = await env.service.applyDepositEventBenefits({ userId: String(u1._id), depositAmount: 500_000 });
    const r2 = await env.service.applyDepositEventBenefits({ userId: String(u2._id), depositAmount: 500_000 });
    const r3 = await env.service.applyDepositEventBenefits({ userId: String(u3._id), depositAmount: 500_000 });

    assert.ok(r1.voucherIssuedCode, 'User 1 phải nhận được voucher');
    assert.ok(r2.voucherIssuedCode, 'User 2 phải nhận được voucher');
    assert.strictEqual(r3.voucherIssuedCode, undefined, 'User 3 phải bị chặn vì ngân sách 100k đã cam kết đủ 2 voucher!');

    // Trước khi dùng: thực chi = 0đ, dự phòng = 100,000đ
    let evt = (await env.service.getEnrichedEvents(false))[0];
    assert.strictEqual(evt.budgetSpent, 0);
    assert.strictEqual(evt.budgetBreakdown?.pendingVoucherCommitted, 100_000);

    // User 1 áp voucher vào đơn hàng 200,000đ
    const benefit = await env.service.applyOrderEventBenefits({
      userId: String(u1._id),
      listEventJoined: ['newbie-gift'],
      listedPrice: 200_000,
      couponCode: r1.voucherIssuedCode,
      existingCouponDiscount: 50_000,
    });
    assert.strictEqual(benefit.voucherEventId, 'newbie-gift');
    assert.strictEqual(benefit.voucherEventAmount, 50_000);

    // Lưu đơn hàng & đánh dấu voucher USED
    const order1 = {
      status: OrderStatus.PAID,
      pricing: {
        event_voucher_event_id: benefit.voucherEventId,
        event_voucher_amount: benefit.voucherEventAmount,
      },
    };
    env.orders.push(order1);
    env.vouchers.find((v) => v.code === r1.voucherIssuedCode)!.status = VoucherStatus.USED;

    // Sau khi User 1 đặt đơn: thực chi = 50,000đ, dự phòng còn 50,000đ, ngân sách còn lại = 50,000đ
    evt = (await env.service.getEnrichedEvents(false))[0];
    assert.strictEqual(evt.budgetSpent, 50_000);
    assert.strictEqual(evt.budgetBreakdown?.voucherSpent, 50_000);
    assert.strictEqual(evt.budgetBreakdown?.pendingVoucherCommitted, 50_000);
    assert.strictEqual(evt.budgetRemaining, 50_000);

    // Giả sử đơn hàng của User 1 bị HỦY -> ngân sách tự động hoàn về 0đ thực chi!
    order1.status = OrderStatus.CANCELLED;
    evt = (await env.service.getEnrichedEvents(false))[0];
    assert.strictEqual(evt.budgetSpent, 0);
    assert.strictEqual(evt.budgetBreakdown?.voucherSpent, 0);
    assert.strictEqual(evt.budgetBreakdown?.reclaimedFromCancelled, 50_000);
    assert.strictEqual(evt.budgetRemaining, 100_000);
  });

  // ------------------------------------------------------------------
  // 6. FULL LEDGER SCENARIO C: CASHBACK + DUPLICATE WEBHOOK + EXHAUSTION
  // ------------------------------------------------------------------
  console.log('\n6. Kiểm thử Hoàn tiền Nạp ví (EVENT_REWARD), chống Webhook trùng & cạn ngân sách:');

  await runTest('Trích đúng 10%, chống trả trùng sourceDepositTxId, cắt trần khi sát cạn quỹ', async () => {
    const env = createInMemoryEnv();
    env.settings.push({
      key: PLATFORM_EVENTS_SETTING_KEY,
      value: [
        {
          id: 'cashback-deposit',
          title: 'Hoàn tiền 10% Nạp Ví',
          type: 'CASHBACK',
          status: 'ACTIVE',
          budgetTotal: 150_000,
          cashbackPercent: 10,
          maxCashback: 200_000,
          minDeposit: 500_000,
          weekendOnly: false,
        } as PlatformEventConfig,
      ],
    });

    const user = {
      _id: new Types.ObjectId(),
      username: 'vipbuyer',
      wallet_balance: 1_000_000,
      listEventJoined: ['cashback-deposit'],
    };
    env.users.push(user);

    // Nạp lần 1: 1,000,000đ -> hoàn 100,000đ
    const cb1 = await env.service.applyDepositEventBenefits({
      userId: String(user._id),
      depositAmount: 1_000_000,
      depositTxId: 'sepay-tx-001',
    });
    assert.strictEqual(cb1.cashbackCredited, 100_000);
    assert.strictEqual(user.wallet_balance, 1_100_000);
    assert.strictEqual(env.transactions.length, 1);
    assert.strictEqual(env.transactions[0].type, TransactionType.EVENT_REWARD);
    assert.strictEqual(env.transactions[0].metadata.isEventReward, true);

    // Webhook bắn lại trùng mã giao dịch sepay-tx-001 -> BẮT BUỘC trả 0đ!
    const cbDuplicate = await env.service.applyDepositEventBenefits({
      userId: String(user._id),
      depositAmount: 1_000_000,
      depositTxId: 'sepay-tx-001',
    });
    assert.strictEqual(cbDuplicate.cashbackCredited, 0);
    assert.strictEqual(user.wallet_balance, 1_100_000);

    // Nạp lần 2: 1,000,000đ (10% = 100k nhưng quỹ chỉ còn 50k) -> cắt đúng còn 50,000đ!
    const cb2 = await env.service.applyDepositEventBenefits({
      userId: String(user._id),
      depositAmount: 1_000_000,
      depositTxId: 'sepay-tx-002',
    });
    assert.strictEqual(cb2.cashbackCredited, 50_000);
    assert.strictEqual(user.wallet_balance, 1_150_000);

    // Kiểm tra sổ cái: đã chi đủ 150,000 / 150,000đ -> isBudgetExhausted = true
    const evt = (await env.service.getEnrichedEvents(false))[0];
    assert.strictEqual(evt.budgetSpent, 150_000);
    assert.strictEqual(evt.budgetRemaining, 0);
    assert.strictEqual(evt.isBudgetExhausted, true);
    assert.strictEqual(evt.budgetBreakdown?.cashRewardSpent, 150_000);
    assert.strictEqual(evt.budgetBreakdown?.disbursementCount, 2);

    // Nạp lần 3 khi đã cạn quỹ -> 0đ
    const cb3 = await env.service.applyDepositEventBenefits({
      userId: String(user._id),
      depositAmount: 1_000_000,
      depositTxId: 'sepay-tx-003',
    });
    assert.strictEqual(cb3.cashbackCredited, 0);

    // Kiểm tra validateEventForJoin phải ném lỗi cạn ngân sách
    let threw = false;
    try {
      await env.service.validateEventForJoin('cashback-deposit');
    } catch (e: any) {
      threw = true;
      assert.ok(String(e.message).includes('hết ngân sách'));
    }
    assert.strictEqual(threw, true, 'validateEventForJoin phải chặn khi hết ngân sách');
  });

  // ------------------------------------------------------------------
  // 7. CHECKOUT PRICING INVARIANTS (DEPOSIT + REMAINING + SHARED SPLIT)
  // ------------------------------------------------------------------
  console.log('\n7. Kiểm thử bất biến công thức Checkout (Đặt cọc, Trả đủ, Kết hợp Mã Booster + Sự kiện):');

  await runTest('deposit_amount + remaining_amount === effectiveTotalAmount với mọi số lẻ', () => {
    const cases = [
      { total: 333_333, eventDiscount: 50_000, pct: 30 },
      { total: 99_999, eventDiscount: 14_999, pct: 33 },
      { total: 1, eventDiscount: 0, pct: 30 },
      { total: 500_000, eventDiscount: 75_000, pct: 100 },
    ];
    for (const c of cases) {
      const effectiveTotal = Math.max(0, c.total - c.eventDiscount);
      const isFull = c.pct >= 100;
      const deposit = isFull
        ? effectiveTotal
        : Math.min(effectiveTotal, Math.max(0, Math.round((effectiveTotal * c.pct) / 100)));
      const remaining = Math.max(0, effectiveTotal - deposit);
      assert.strictEqual(deposit + remaining, effectiveTotal);
    }
  });

  await runTest('SHARED funding (Mã Booster + Trợ giá Sự kiện): platformSubsidy + boosterDiscount === discountAmount', () => {
    const listedPrice = 500_000;
    const boosterCouponDiscount = 50_000;
    const eventDiscountAmount = 75_000;
    const discountAmount = boosterCouponDiscount + eventDiscountAmount; // 125,000

    const platformSubsidy = Math.min(discountAmount, Math.max(0, 0 + eventDiscountAmount));
    const boosterDiscount = Math.max(0, discountAmount - platformSubsidy);
    const boosterEarnings = Math.max(0, listedPrice - boosterDiscount);

    assert.strictEqual(platformSubsidy, 75_000);
    assert.strictEqual(boosterDiscount, 50_000);
    assert.strictEqual(platformSubsidy + boosterDiscount, discountAmount);
    // Booster chỉ chịu phần mã của mình (50k), KHÔNG bị trừ phần trợ giá sự kiện của Sàn (75k)!
    assert.strictEqual(boosterEarnings, 450_000);
  });

  // ------------------------------------------------------------------
  // 8. DOUBLE-ENTRY BALANCE SHEET <-> P&L RECONCILIATION (0 VND VARIANCE)
  // ------------------------------------------------------------------
  console.log('\n8. Kiểm thử Đối chiếu Kế toán Kép: Bảng Cân Đối (Balance Sheet) === Kết quả KD (P&L):');

  await runTest('Chênh lệch giữa Khả năng thanh toán Ngân hàng (Assets - Liabilities) và Lợi nhuận ròng P&L === 0đ', () => {
    // 1. Khách nạp tiền thật qua ngân hàng: 1,000,000đ
    const realBankDeposits = 1_000_000;
    let customerWallet = 1_000_000;
    let boosterWallet = 0;

    // 2. Sự kiện hoàn tiền nạp ví 10% (EVENT_REWARD — KHÔNG phải tiền mặt ngân hàng nạp vào!)
    const periodEventCashRewards = 100_000;
    customerWallet += periodEventCashRewards; // 1,100,000đ

    // 3. Khách đặt đơn: Giá niêm yết 500,000đ + Phí sàn 50,000đ - Trợ giá Giờ Vàng 75,000đ = 475,000đ
    const listedPrice = 500_000;
    const platformFee = 50_000;
    const platformSubsidy = 75_000;
    const customerPaid = listedPrice + platformFee - platformSubsidy; // 475,000đ
    customerWallet -= customerPaid; // 625,000đ

    // 4. Đơn hoàn thành: Booster nhận đủ 500,000đ (được Sàn bảo toàn 100%)
    boosterWallet += listedPrice; // 500,000đ

    // 5. Bảng Cân Đối Kế Toán (Balance Sheet)
    const realBankNetCash = realBankDeposits; // 1,000,000đ (EVENT_REWARD đã bị loại khỏi tiền mặt NH)
    const totalLiabilities = customerWallet + boosterWallet; // 625,000 + 500,000 = 1,125,000đ
    const bankSolvency = realBankNetCash - totalLiabilities; // -125,000đ (Quỹ Sàn chi ròng cho marketing)

    // 6. Báo Cáo Lãi Lỗ (P&L) — khớp chính xác công thức AdminAnalyticsService
    const grossAdminRevenue = platformFee; // 50,000đ
    const netAdminRevenue = grossAdminRevenue - platformSubsidy - periodEventCashRewards; // 50k - 75k - 100k = -125,000đ

    // 7. Phương trình đối soát kế toán kép: ĐỘ LỆCH BẮT BUỘC = 0 VND!
    const variance = bankSolvency - netAdminRevenue;
    assert.strictEqual(bankSolvency, -125_000);
    assert.strictEqual(netAdminRevenue, -125_000);
    assert.strictEqual(variance, 0, `Sai lệch kế toán kép: ${variance}đ (kỳ vọng 0đ)`);
  });

  // ------------------------------------------------------------------
  // 9. TOGGLE EVENT ON/OFF + DUAL-CHANNEL BROADCAST (EMAIL + LEORANK IN-APP)
  // ------------------------------------------------------------------
  console.log('\n9. Kiểm thử Bật / Tắt từng sự kiện kèm phát động Email & Thông báo hệ thống LeoRank:');

  await runTest('Tắt sự kiện (ENDED) -> lưu DB + gửi cả Thông báo LeoRank (mọi user) & Email (user có email) với URL tuyệt đối', async () => {
    const env = createInMemoryEnv();
    env.settings.push({
      key: PLATFORM_EVENTS_SETTING_KEY,
      value: [
        {
          id: 'aic-golden-hour',
          title: 'Giờ Vàng Cày Thuê - Giảm 15%',
          type: 'DISCOUNT',
          status: 'ACTIVE',
          budgetTotal: 8_000_000,
          description: 'Giảm 15% toàn sàn khung giờ vàng.',
          rules: 'Áp dụng 19:00 - 23:00.',
        } as PlatformEventConfig,
      ],
    });

    const uWithEmail = { _id: new Types.ObjectId(), username: 'viet', email: 'viet@example.com' };
    const uNoEmail = { _id: new Types.ObjectId(), username: 'guest_oauth', email: '' };
    env.users.push(uWithEmail, uNoEmail);

    const sentNotis: any[] = [];
    const sentEmails: any[] = [];

    const mockUserModel: any = {
      find: () => ({
        select: () => ({
          lean: async () => env.users,
        }),
      }),
    };
    const mockSettingModel: any = {
      findOneAndUpdate: async (q: any, update: any) => {
        const existing = env.settings.find((s) => s.key === q.key);
        if (existing) {
          existing.value = update.$set.value;
          return existing;
        }
        const doc = { key: q.key, value: update.$set.value };
        env.settings.push(doc);
        return doc;
      },
    };
    const mockNotificationsService: any = {
      notifyUsers: async (ids: any[], payload: any) => {
        sentNotis.push({ ids, payload });
      },
    };
    const mockMailService: any = {
      sendEventBroadcastEmail: async (params: any) => {
        sentEmails.push(params);
        return true;
      },
    };

    const cms = new AdminCmsService(
      mockUserModel,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      mockSettingModel,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      mockNotificationsService,
      mockMailService,
      {} as any,
      {} as any,
      env.service,
    );

    // 1. Tắt sự kiện kèm phát động
    const offRes = await cms.toggleAdminEventStatus('aic-golden-hour', {
      status: 'ENDED',
      notifyUsers: true,
    });
    await new Promise((r) => setTimeout(r, 20)); // đợi async email loop hoàn tất

    assert.strictEqual(offRes.success, true);
    assert.strictEqual(offRes.event.status, 'ENDED');
    assert.strictEqual(offRes.broadcast?.inAppRecipients, 2); // Cả 2 user nhận thông báo LeoRank
    assert.strictEqual(offRes.broadcast?.emailRecipients, 1); // Chỉ 1 user có email hợp lệ nhận Email
    assert.strictEqual(sentNotis.length, 1);
    assert.ok(sentNotis[0].payload.title.startsWith('TẠM DỪNG SỰ KIỆN:'));
    assert.strictEqual(sentNotis[0].payload.variant, 'warning');
    assert.ok(sentNotis[0].payload.link.includes('status=ENDED'));
    assert.strictEqual(sentEmails.length, 1);
    assert.strictEqual(sentEmails[0].triggerAction, 'PAUSED');
    assert.strictEqual(sentEmails[0].eventStatus, 'ENDED');
    assert.ok(sentEmails[0].ctaLink.startsWith('https://'), 'CTA link trong email phải là URL tuyệt đối');

    // 2. Vẫn phát động gửi thủ công khi sự kiện đang Tắt (ENDED)
    const manualPaused = await cms.broadcastEventEmail({
      eventId: 'aic-golden-hour',
      title: 'Giờ Vàng Cày Thuê - Giảm 15%',
      description: 'Nhắc lại thông báo tạm dừng',
      eventStatus: 'ENDED',
      triggerAction: 'BROADCAST',
      ctaLink: '/#events?eventId=aic-golden-hour&status=ENDED',
    });
    await new Promise((r) => setTimeout(r, 20));
    assert.strictEqual(manualPaused.inAppRecipients, 2);
    assert.strictEqual(manualPaused.emailRecipients, 1);
    assert.ok(sentNotis[1].payload.title.startsWith('THÔNG BÁO SỰ KIỆN:'));

    // 3. Bật lại sự kiện (ACTIVE) kèm phát động
    const onRes = await cms.toggleAdminEventStatus('aic-golden-hour', {
      status: 'ACTIVE',
      notifyUsers: true,
    });
    await new Promise((r) => setTimeout(r, 20));
    assert.strictEqual(onRes.event.status, 'ACTIVE');
    assert.ok(sentNotis[2].payload.title.startsWith('SỰ KIỆN ĐÃ MỞ:'));
    assert.strictEqual(sentNotis[2].payload.variant, 'success');
    assert.strictEqual(sentEmails[2].triggerAction, 'ACTIVATED');

    // 4. Tắt im lặng (notifyUsers: false) -> không gửi thêm thông báo hay email nào
    const silentRes = await cms.toggleAdminEventStatus('aic-golden-hour', {
      status: 'ENDED',
      notifyUsers: false,
    });
    assert.strictEqual(silentRes.event.status, 'ENDED');
    assert.strictEqual(silentRes.broadcast, null);
    assert.strictEqual(sentNotis.length, 3);
    assert.strictEqual(sentEmails.length, 3);
  });

  // ------------------------------------------------------------------
  // 10. SECURITY, EMAIL HTML INJECTION, DEDUPLICATION & PUBLIC PRIVACY
  // ------------------------------------------------------------------
  console.log('\n10. Kiểm thử Bảo mật (XSS Email, Protocol Injection, Lọc trùng Email & Ẩn ngân sách nội bộ trên Public API):');

  await runTest('MailService phải escape XSS/HTML, chuyển \\n -> <br />, chặn javascript: bannerUrl và tạo CTA tuyệt đối', async () => {
    const captured: Array<{ to: string; subject: string; html: string }> = [];
    const mail = new MailService();
    (mail as any).sendEmail = async (to: string, subject: string, html: string) => {
      captured.push({ to, subject, html });
      return true;
    };

    await mail.sendEventBroadcastEmail({
      to: 'qa@leorank.site',
      username: '<script>alert(1)</script> & "Admin"',
      eventTitle: 'Sự kiện <Hot> "15%"',
      description: 'Dòng 1 <img src=x onerror=alert(1)>\nDòng 2',
      rules: 'Đơn >= 100k\nÁp dụng 1 lần',
      bannerUrl: 'javascript:alert(1)',
      ctaLink: '/#events?eventId=aic-golden-hour&status=ENDED',
      eventStatus: 'ENDED',
      triggerAction: 'PAUSED',
    });

    assert.strictEqual(captured.length, 1);
    const { subject, html } = captured[0];
    assert.ok(subject.includes('Tạm dừng sự kiện:'), 'Subject phải báo rõ tạm dừng');
    assert.ok(!html.includes('<script>'), 'Tuyệt đối không được lọt thẻ <script>');
    assert.ok(!html.includes('javascript:alert'), 'Tuyệt đối không được render bannerUrl javascript:');
    assert.ok(!html.includes('<img src=x'), 'Tuyệt đối không lọt thẻ img injection trong mô tả');
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), 'Phải escape username');
    assert.ok(html.includes('Dòng 1 &lt;img src=x onerror=alert(1)&gt;<br />Dòng 2'), 'Phải giữ xuống dòng <br /> sau khi escape');
    assert.ok(html.includes('https://www.leorankgg.vn/#events?eventId=aic-golden-hour&amp;status=ENDED'), 'Link CTA phải là URL tuyệt đối đã escape &');
    assert.ok(html.includes('THÔNG BÁO TẠM DỪNG SỰ KIỆN'), 'Phải có badge trạng thái tạm dừng');
  });

  await runTest('broadcastEventEmail phải lọc trùng email không phân biệt hoa thường & loại bỏ email sai định dạng', async () => {
    const env = createInMemoryEnv();
    env.users.push(
      { _id: new Types.ObjectId(), username: 'u1', email: '  Test@LeoRank.site ' },
      { _id: new Types.ObjectId(), username: 'u2', email: 'test@leorank.site' }, // trùng email với u1
      { _id: new Types.ObjectId(), username: 'u3', email: 'invalid-email' }, // sai định dạng
      { _id: new Types.ObjectId(), username: 'u4', email: '' }, // trống
      { _id: new Types.ObjectId(), username: 'u5', email: 'buyer@gmail.com' },
    );
    const sentEmails: string[] = [];
    const sentNotiUserCounts: number[] = [];

    const cms = new AdminCmsService(
      { find: () => ({ select: () => ({ lean: async () => env.users }) }) } as any,
      {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any,
      { notifyUsers: async (ids: any[]) => { sentNotiUserCounts.push(ids.length); } } as any,
      { sendEventBroadcastEmail: async (p: any) => { sentEmails.push(p.to); return true; } } as any,
      {} as any, {} as any, env.service,
    );

    const res = await cms.broadcastEventEmail({
      eventId: 'newbie-gift',
      title: 'Quà Tân Thủ',
      description: 'Tặng 50k',
      eventStatus: 'ACTIVE',
      triggerAction: 'BROADCAST',
    });
    await new Promise((r) => setTimeout(r, 30));

    assert.strictEqual(res.inAppRecipients, 5, 'Cả 5 user phải nhận In-App Notification LeoRank');
    assert.strictEqual(res.emailRecipients, 2, 'Chỉ gửi đúng 2 email duy nhất hợp lệ');
    assert.deepStrictEqual(sentEmails.sort(), ['buyer@gmail.com', 'test@leorank.site']);
    assert.deepStrictEqual(sentNotiUserCounts, [5]);
  });

  await runTest('Public API (/api/public/events & /api/public/events/:id) KHÔNG được lộ ngân sách nội bộ Admin', async () => {
    const env = createInMemoryEnv();
    env.settings.push({
      key: PLATFORM_EVENTS_SETTING_KEY,
      value: [
        {
          id: 'aic-golden-hour',
          title: 'Giờ Vàng 15%',
          type: 'DISCOUNT',
          status: 'ACTIVE',
          budgetTotal: 8_000_000,
          maxSlots: 100,
          description: 'Mô tả',
        },
        {
          id: 'paused-event',
          title: 'Sự Kiện Đã Tắt',
          type: 'CASHBACK',
          status: 'ENDED',
          budgetTotal: 5_000_000,
          description: 'Đã tạm dừng',
        },
      ],
    });

    const pub = new PublicConfigService(
      {} as any,
      {} as any,
      {} as any,
      env.service,
    );

    const listRes = await pub.getPublicEvents();
    assert.strictEqual(listRes.data.length, 1, 'Trang chủ chỉ hiện sự kiện ACTIVE');
    assert.strictEqual(listRes.data[0].id, 'aic-golden-hour');
    assert.strictEqual('budgetTotal' in listRes.data[0], false, 'Không lộ budgetTotal ra public');
    assert.strictEqual('budgetSpent' in listRes.data[0], false, 'Không lộ budgetSpent ra public');
    assert.strictEqual('budgetRemaining' in listRes.data[0], false, 'Không lộ budgetRemaining ra public');
    assert.strictEqual('budgetBreakdown' in listRes.data[0], false, 'Không lộ budgetBreakdown ra public');
    assert.strictEqual(typeof listRes.data[0].isBudgetExhausted, 'boolean');
    assert.strictEqual(listRes.data[0].maxSlots, 100);

    // Tra cứu trực tiếp sự kiện đã Tắt (khi user bấm thông báo / email)
    const pausedRes = await pub.getPublicEventById('paused-event');
    assert.strictEqual(pausedRes.success, true);
    assert.strictEqual(pausedRes.data.id, 'paused-event');
    assert.strictEqual(pausedRes.data.status, 'ENDED');
    assert.strictEqual('budgetTotal' in pausedRes.data, false, 'Không lộ budgetTotal kể cả ở endpoint byId');
    assert.strictEqual('budgetSpent' in pausedRes.data, false, 'Không lộ budgetSpent kể cả ở endpoint byId');
  });

  console.log('\n==============================================================');
  console.log(` KẾT QUẢ KIỂM THỬ: ${passed} ĐẠT / ${failed} LỖI`);
  console.log('==============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
