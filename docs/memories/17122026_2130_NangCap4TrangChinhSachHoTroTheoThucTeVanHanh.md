### 2026-12-17 21:30 (GMT+7) — Nâng cấp 4 trang chính sách & hỗ trợ (`/privacy`, `/terms`, `/help`, `/contact`) theo thực tế vận hành

- **Thay đổi:**
  - `src/app/privacy/page.tsx`: Bổ sung `alternates.canonical` và **Quy trình 04 bước hạn chế xử lý, xóa & hủy dữ liệu cá nhân** (24h xác minh, tối đa 72h làm việc xử lý) theo Điều 5 NĐ 248/2026/NĐ-CP.
  - `src/app/terms/page.tsx`: Chuẩn hóa lại vai trò trung gian kết nối Booster độc lập, mô tả đúng luồng **Nạp VietQR/SePay → Tạm giữ thanh toán đơn → Số dư chờ đối soát (`pending_balance`) → Số dư khả dụng & Rút tiền**, trình tự đặt hàng 04 bước và thời hạn SLA khiếu nại (phản hồi 2h, xử lý 2–24h).
  - `src/app/help/page.tsx`: Đồng bộ câu trả lời FAQ với luồng thực tế trong codebase (bỏ thông tin cũ không khớp về phí kích hoạt/cọc Booster cố định, làm rõ luồng ví SePay & đối soát).
  - `src/app/contact/page.tsx`: Bổ sung bảng **Cam kết thời hạn tiếp nhận & xử lý sự cố (SLA)** và chuẩn hóa `text-base sm:text-sm` chống iOS auto-zoom trên form liên hệ.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).
