### 2026-12-23 18:38 (GMT+7) — Rà soát toàn bộ Project & Chuẩn hóa V2 cho mô hình Cá nhân kinh doanh (Zero-Wallet)

- **Phát hiện & Vá lỗi nghiêm trọng trước khi bật Production:**
  - `order-checkout.service.ts` & `order-settlement.service.ts`: Bổ sung `await` cho `this.financeV2Service.isV2Enabled()` (trước đó thiếu `await` khiến `Promise` luôn truthy dù `FINANCE_MODEL_V2_ENABLED=false`).
  - `backend/src/modules/webhooks/webhooks.service.ts`: Sửa nhánh **3.6** nhận thanh toán `LR...` từ `'AWAITING_PAYMENT'` ➔ `'PENDING'` sai enum sang `OrderStatus.PENDING_PAYMENT` ➔ `OrderStatus.PAID`, cập nhật đầy đủ `payment.is_locked`, `deposit_paid`, `final_paid`, `pricing.settlement_status`, `timeline` và bắn `broadcastBoosterJobsUpdated()`.
- **Hoàn thiện vòng đời V2 & Admin Toggle:**
  - `backend/src/modules/orders/services/order-lifecycle.service.ts` & `order-checkout.service.ts`: Hỗ trợ V2 trong `completeOrder()` (tạo `RefundTransaction` khi có `escrowRefundAmount` và gọi `accrueContractorEarning` khi hoàn tất 100%) và `cancelOrder()` (tạo `RefundTransaction` hoàn tiền về TK gốc khi hủy đơn đã `PAID`).
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Tự động chuyển `ContractorEarning` từ `HELD` ➔ `AVAILABLE` khi quá `holdUntil` trong `getContractorEarnings()`, thêm `createSystemRefundRecord()` và `POST /api/finance-v2/admin/toggle` (`ADMIN` only) bật/tắt `FINANCE_MODEL_V2_ENABLED` qua `SystemSetting`.
  - `src/app/(dashboard)/admin/finance-v2/page.tsx` & `src/app/(dashboard)/booster/earnings/page.tsx`: Thêm nút bật/tắt chế độ Zero-Wallet kèm Custom Confirmation Modal tại `/admin/finance-v2`; bỏ wording *"Công ty"* để phù hợp mô hình Cá nhân kinh doanh.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.
