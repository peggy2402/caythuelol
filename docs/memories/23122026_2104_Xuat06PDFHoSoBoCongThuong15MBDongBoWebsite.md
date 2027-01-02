### 2026-12-23 21:04 (GMT+7) — Xuất 06 PDF Hồ sơ Bộ Công Thương (<= 15MB) & Đồng bộ Website

- **Bộ 06 file PDF chuẩn thể thức NĐ 30/2020/NĐ-CP (`ho-so-bct/` trên máy local):**
  - `01-Chinh-sach-bao-mat.pdf`, `02-Phuong-thuc-tiep-nhan-va-giai-quyet-khieu-nai.pdf`, `03-Chinh-sach-gia.pdf`, `04-Chinh-sach-ve-thanh-toan.pdf`, `05-Dieu-kien-han-che-cung-cap-dich-vu.pdf`, `06-Phuong-thuc-cung-cap-dich-vu-cham-dut-va-hoan-tien.pdf` (dung lượng ~232–309 KB/file, đạt chuẩn <= 15MB).
- **Đồng bộ giao diện Website (`src/`):**
  - Tạo [TmdtPolicyLayout.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/legal/TmdtPolicyLayout.tsx) và 06 trang chính sách công khai (`/chinh-sach-bao-mat`, `/co-che-giai-quyet-khieu-nai`, `/chinh-sach-gia`, `/chinh-sach-thanh-toan`, `/dieu-kien-cung-cap-dich-vu`, `/chinh-sach-hoan-tien-cham-dut-dich-vu`) khớp 100% nội dung PDF.
  - Cập nhật [EsportsFooter.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/EsportsFooter.tsx): Bỏ wording *"Sàn giao dịch"* & *"ký quỹ Escrow"*, bổ sung thông tin chủ sở hữu (Trần Văn Chiến • MST/CCCD 031203010921 • TDP Quảng Thanh 3, P. Lê Ích Mộc, TP. Hải Phòng • 0862.587.229 • tranvanchien24022003@gmail.com) và 06 đường dẫn chính sách TMĐT.
- **Kiểm thử:** `npx tsc --noEmit` PASS (0 lỗi).
