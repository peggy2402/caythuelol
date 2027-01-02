### 2026-12-31 23:26 (GMT+7) — Sửa lỗi `• ()`, nâng cấp Modal Từ chối Admin & Chống spam gửi lại yêu cầu chi trả Model B

- **[PayoutRequest.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/PayoutRequest.ts), [finance-v2.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.controller.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts):**
  - Thêm `rejectReasonCode` và `rejectedAt` vào `PayoutRequest`; bắt buộc nhập `note >= 5 ký tự` khi chọn lý do `OTHER`.
  - Bổ sung `evaluatePayoutEligibility()` chống spam 3 lớp ở cả `getContractorEarningsAndPayouts` và `createContractorPayoutRequest`: (1) chặn khi đang có yêu cầu `PENDING`/`APPROVED`/`PROCESSING`, (2) giới hạn tối đa 3 lần bị từ chối trong 24h, (3) cooldown 15 phút sau lần bị từ chối gần nhất & bắt buộc đổi thông tin ngân hàng nếu bị từ chối với mã `BANK_INFO_INVALID`.
- **[admin/finance-v2/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/finance-v2/page.tsx):**
  - Sửa lỗi hiển thị `• ()` bằng cách đọc `p.bankInfoSnapshot || p.bankInfo` trên cả thẻ danh sách và popup Duyệt chi trả.
  - Nâng cấp Modal Từ chối với 5 lựa chọn lý do nhanh (khi chọn `Khác` bắt buộc nhập lý do chi tiết) và đổi text sang *"hoàn về trạng thái Khả dụng"*.
- **[booster/earnings/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/earnings/page.tsx):**
  - Hiển thị hộp **Lý do từ chối** (`p.note`) ngay dưới mỗi đợt `REJECTED`.
  - Hiển thị banner cảnh báo & đếm ngược thời gian chờ (`MM:SS`) / nút `Cập nhật STK ngay` trên nút `Gửi yêu cầu thanh toán`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
