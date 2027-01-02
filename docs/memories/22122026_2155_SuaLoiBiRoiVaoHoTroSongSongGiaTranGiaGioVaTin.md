### 2026-12-22 21:55 (GMT+7) — Sửa lỗi `keo-rank` bị rơi vào `net-wins`, hỗ trợ song song Giá/Trận & Giá/Giờ và tinh gọn cấu hình Booster theo từng game

- **Nguyên nhân đã sửa:**
  - `src/app/services/[game]/[service]/page.tsx`: `isBasePointBoost` trước đó bắt mọi dịch vụ có `pricingType === 'PER_UNIT'`, làm `keo-rank`, `slot-cam-acc`, `slot-cung` bị rơi vào `PointAndStarBoostSection` (`net-wins`) thay vì `CustomServiceSection`.
- **Thay đổi:**
  - `src/app/services/[game]/[service]/page.tsx`: Giới hạn `isBasePointBoost` chỉ áp dụng cho `isBuiltInDedicatedSlug(serviceSlug)` (`net-wins` / `star-boost` / `TIER_PER_POINT`).
  - `src/lib/service-slug.ts`, `src/lib/games.ts`, `booster-marketplace.service.ts`, `ServiceUpsertModal.tsx`, `ServiceCardItem.tsx`: Bỏ lựa chọn "Trọn gói" khỏi `keo-rank` / `slot-cam-acc` / `slot-cung` (chỉ giữ Trọn gói cho `top-tuong`), cho phép Booster nhập đồng thời **Giá / Số Trận** và **Giá / Giờ (Max 24h)**; ẩn mục chọn *"Cầm Acc"* và *"Chọn Tướng"* khi cấu hình **LMHT / Riot** (chỉ giữ cho Liên Quân AOV).
  - `CustomServiceSection.tsx` & `page.tsx`: Thêm bộ chuyển đổi **"Hình thức tính giá" (`Theo Số Trận` vs `Theo Giờ · Max 24h`)** ngay trên giao diện Customer, tự cập nhật đơn giá, số lượng tối đa 24h và ẩn mật khẩu/Duo/Livestream cho `keo-rank` & `slot-cung`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), kiểm chứng lại trực tiếp qua trình duyệt trên `http://localhost:3000/services/lol/keo-rank`.
