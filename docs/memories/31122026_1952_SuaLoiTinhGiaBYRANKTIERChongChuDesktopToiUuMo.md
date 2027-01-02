### 2026-12-31 19:52 (GMT+7) — Sửa lỗi tính giá BY_RANK_TIER, chồng chữ Desktop & tối ưu Mobile UI trên `/services/lol/keo-rank`

- **[services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx) & [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx):**
  - Thêm `isLolKeoRank`, `keoRankMode`, `keoRankFromTier`, `keoRankToTier` vào dependency array của `calculation` `useMemo` để giá tổng bên Tóm tắt luôn khớp 100% với bảng giá Rank.
  - Hiển thị `Mục tiêu Rank: [Rank hiện tại] ➔ [Rank mong muốn]` trên thẻ Tóm tắt thay vì `3 Trận / 10.000 đ`.
  - Bỏ qua `input[type=checkbox|radio|...]` trong `isEditable` để thanh Sticky Bottom Mobile không bị ẩn khi người dùng chạm vào checkbox.
- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx) & [lolKeoRankTiers.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/lolKeoRankTiers.ts):**
  - Chuyển 3 thẻ **Hình Thức Tính Giá** sang bố cục dọc (`flex-col justify-between`) chống đè chữ ở Desktop.
  - Thu gọn lưới chọn 10 Rank thành `grid-cols-5` (chỉ 2 hàng trên Mobile).
  - Rút gọn 4 điều khoản **Quy Định & Cam Kết Kéo Rank** và highlight vàng nổi bật (`bg-amber-500/[0.06] border-amber-500/40`).
- **Kiểm thử:** `npx tsc --noEmit` PASS.
