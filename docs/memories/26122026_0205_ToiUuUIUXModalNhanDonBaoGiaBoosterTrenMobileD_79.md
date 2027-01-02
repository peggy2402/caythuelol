### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
