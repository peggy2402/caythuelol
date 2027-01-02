### 2026-12-25 10:47 (GMT+7) — Sửa lỗi trùng giải ngân khi đánh giá Booster (Model B) & Việt hóa trạng thái `/booster/earnings`

- **Nguyên nhân:** Khi Khách hàng đánh giá Booster sau khi hoàn thành đơn, `OrderLifecycleService.rateBooster()` chưa kiểm tra `financeV2Service.isV2Enabled()` nên vẫn cộng `baseBoosterValue` vào `booster.wallet_balance` (V1) trong khi đơn đã được ghi nhận trên sổ cái `ContractorEarning` (V2).
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts)):**
  - Thêm `releaseContractorEarning(orderId, boosterId)` trong `FinanceV2Service` để mở khóa `ContractorEarning` từ `HELD`/`PENDING` sang `AVAILABLE`.
  - Cập nhật `OrderLifecycleService.rateBooster()`: khi bật V2 (`isV2Enabled() === true`), chỉ mở khóa `ContractorEarning` sang `AVAILABLE` và gửi thông báo cho Booster, tuyệt đối không cộng trùng vào `wallet_balance` V1.
- **Frontend ([wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx) & [booster/earnings/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/earnings/page.tsx)):**
  - Đổi nút `"Thu nhập CTV (Model B)"` thành `"Thu nhập CTV"`; ẩn nút `Rút tiền` (V1) đối với Booster khi đang bật V2 và `availableBalance <= 0` (vẫn giữ cho Booster có số dư V1 cũ > 0 rút nốt).
  - Loại bỏ toàn bộ mã kỹ thuật (`HELD`, `AVAILABLE`, `PAID`, `Model B`, `Gross`, `Ref`) trên `/booster/earnings`, thay bằng nhãn tiếng Việt tự nhiên qua `EARNING_STATUS_META` và `PAYOUT_STATUS_META`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
