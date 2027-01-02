### 2026-12-24 12:43 (GMT+7) — Bổ sung Khối "Đội Hình Đề Xuất" & Công Cụ Gợi Ý Xoay Bài Theo Tướng Đang Có (`/tft/comps`)

- **Thay đổi ([TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx)):**
  - **Khối 3 Đội Hình Đề Xuất Theo Dữ Liệu Meta:** Tự động chọn 3 bài không trùng lặp từ pool Tier S/A (`An Toàn Top 4`, `Tỷ Lệ Thắng Cao`, `Ít Bị Tranh Bài`) kèm top 5 tướng, chỉ số, nút Copy mã đội hình và bấm vào để cuộn thẳng tới & mở chi tiết đội hình đó.
  - **Công cụ Gợi ý xoay bài theo tướng đang có:** Cho phép chọn 1–6 tướng đang có trên sân (có ô tìm nhanh tướng), tự động lọc, chấm điểm khớp (`Khớp X/Y tướng`), sắp xếp ưu tiên đội hình khớp nhiều tướng nhất + làm nổi bật viền vàng các tướng đã khớp.
- **Kiểm thử:** `npx tsc --noEmit`.
