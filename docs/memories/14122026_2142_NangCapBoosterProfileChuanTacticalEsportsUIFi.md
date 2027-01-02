### 2026-12-14 21:42 (GMT+7) — Nâng cấp Booster Profile (`/b/[username]`) chuẩn Tactical Esports UI & Fix UI/UX đa trang

- **`src/app/b/[username]/page.tsx`:**
  - Thiết kế lại toàn bộ giao diện theo mẫu **Tactical Esports UI**: thanh điều hướng sticky có breadcrumb kỹ thuật + trạng thái `Sẵn sàng nhận đơn` pulse, bố cục Split-Screen (`lg:col-span-4` Player Dossier sticky bên trái với banner tech-grid, avatar viền neon volt/emerald, 2×2 KPI & 4 tiêu chuẩn vận hành | `lg:col-span-8` Bio, Game/Dịch vụ, Rank & Phong độ 30d song song, Chuyên môn).
- **`src/app/globals.css`:** Bổ sung rule `input:-webkit-autofill` tối màu, triệt tiêu lỗi nền trắng chói khi trình duyệt tự điền ở `/profile` và toàn hệ thống.
- **`src/app/(dashboard)/booster/dashboard/page.tsx`:** Sửa tiêu đề KPI bị cắt dấu `...` trên cả 1280px & 360px, thêm `whitespace-nowrap` cho 2 nút CTA Hero.
- **`backend/scripts/prepare-production-launch.ts`, `backend/package.json`:** Thêm cờ `--wipe-users` (`prepare:check:full`, `prepare:prod:full`) bảo vệ `ADMIN` & `socialaccounts`.
- Kiểm thử: Browser audit 7 trang (`1280×720` & `360×800`), `npx tsc --noEmit` (0 lỗi).
