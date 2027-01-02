### 2026-12-22 23:02 (GMT+7) — Ẩn & lọc triệt để các dịch vụ đã ngừng (`battle-pass`, `duo-stack-team`, `duo-boost`) khỏi dữ liệu Booster cũ & giao diện Customer

- **Nguyên nhân:** Các Booster từng lưu `battle-pass` hoặc gói tùy chỉnh cũ `duo-stack-team` trong `booster_info.service_settings.customServices` trên MongoDB vẫn bị trả về ở API công khai và trang `/services/[game]`.
- **Thay đổi:**
  - `src/lib/service-slug.ts`: Thêm `RETIRED_SERVICE_SLUGS` (`battle-pass`, `duo-stack-team`, `duo-boost`) và `isRetiredServiceSlug()`.
  - `backend/src/modules/boosters/services/booster-marketplace.service.ts` & `booster-workspace.service.ts`: Lọc bỏ các slug đã ngừng khỏi API `/api/boosters/services` và tự động dọn khi Booster lưu cấu hình.
  - `src/app/services/[game]/page.tsx`, `src/app/services/[game]/[service]/page.tsx`, `src/components/BoosterCard.tsx`, `src/app/b/[username]/page.tsx`, `src/app/(dashboard)/booster/services/page.tsx`: Lọc bỏ khỏi danh sách dịch vụ & hồ sơ Booster, đồng thời chuyển hướng các URL cũ `/services/[game]/battle-pass` và `/services/[game]/duo-stack-team` về `/services/[game]`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).
