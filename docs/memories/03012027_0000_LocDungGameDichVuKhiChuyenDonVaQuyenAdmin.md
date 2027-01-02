# Lọc đúng Booster theo Tựa game & Dịch vụ khi Chuyển đơn + Mở quyền cho Admin
**Thời gian:** 03/01/2027 00:00 (GMT+7)

## Nguyên nhân
- Trong `OrderLifecycleService.getTransferCandidates()`, điều kiện `supportsService` kiểm tra `settings.enabledServices` mà **không kiểm tra `supportsGame`**, và `pool` còn fallback về `allMapped`, khiến Booster chỉ cấu hình Valorant (như `Trantiendat1309`) vẫn bị gắn nhãn `Đúng dịch vụ` trong đơn Liên Quân (`AOV`), đồng thời không loại `assignedBoosterId` hiện tại khi Admin chuyển đơn.
- Nút `"Chuyển đơn cho Booster khác"` trong [OrderDisputeBanner.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderDisputeBanner.tsx#L555) chỉ kiểm tra `isBooster` thay vì `(isBooster || isAdmin)`.

## Thay đổi
- [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts):
  - `getTransferCandidates()`: Loại trừ thêm `assignedBoosterId`; bắt buộc `supportsGame === true` mới xét `supportsService`; ưu tiên `gameCfg.enabledServices`; bỏ fallback sang `allMapped` (chỉ lấy `serviceMatches` hoặc `gameMatches`).
  - `handoverOrder()`: Hiển thị đúng `Admin @...` khi Admin chuyển đơn và bắn `broadcastBoosterJobsUpdated(previousBoosterId)` để cập nhật realtime mất đơn khỏi màn Booster cũ.
- [OrderDisputeBanner.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderDisputeBanner.tsx): Cho phép `(isBooster || isAdmin)` mở modal `"Chuyển đơn cho Booster khác"`.

## Kiểm thử
- `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.
