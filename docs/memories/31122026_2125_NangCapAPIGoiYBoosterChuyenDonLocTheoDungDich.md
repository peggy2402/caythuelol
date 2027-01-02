### 2026-12-31 21:25 (GMT+7) — Nâng cấp API gợi ý Booster chuyển đơn (`GET /api/orders/:id/transfer-candidates`) lọc theo đúng Dịch vụ + Sandbox/Production

- **[order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts):** Nâng cấp `getTransferCandidates()` tách biệt `isTestAccount` (Sandbox vs Production), kiểm tra `supportsService` từ `customServices` & `enabledServices` khớp đúng tựa game + dịch vụ của đơn (VD: `lol/keo-rank`), ưu tiên xếp trên đầu các Booster hỗ trợ đúng dịch vụ và hiển thị fallback cùng game nếu chưa có Booster đúng dịch vụ.
- **[TransferOrderModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/orders/TransferOrderModal.tsx):** Hiển thị badge **`Đúng dịch vụ`** / **`Đúng game`** và hiển thị rõ thông báo lỗi API nếu có (không nuốt lỗi thành danh sách rỗng).
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
