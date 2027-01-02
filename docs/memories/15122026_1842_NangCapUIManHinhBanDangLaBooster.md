### 2026-12-15 18:42 (GMT+7) — Nâng cấp UI màn hình "Bạn Đang Là Booster" (`/boosters/apply`)

- **`src/app/boosters/apply/page.tsx`:** Sửa lỗi thẻ Card bị dính sát/cắt viền dưới `<Navbar />` (tách `<Navbar />` khỏi flex center và thêm `pt-24 sm:pt-28 pb-12`), nâng cấp giao diện Dark Glassmorphism (`max-w-lg`, thanh gradient trên cùng, ambient glow, badge trạng thái) và bổ sung 2 nút lối tắt nhanh **Sàn Nhận Đơn** (`/booster/jobs`) & **Cấu Hình Dịch Vụ** (`/booster/services`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
