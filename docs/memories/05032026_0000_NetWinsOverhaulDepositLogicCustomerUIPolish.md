15. 2026-03-05 — Net Wins Overhaul, Deposit Logic & Customer UI Polish

- **Net Wins Service (`/booster/services/lol/net-wins`):**
  - **Redesign:** Thiết kế lại toàn bộ trang cấu hình. Chia thành 2 phần: "Mô phỏng Đặt đơn" (Booking) và "Mô phỏng Quyết toán" (Settlement).
  - **Financial Logic:** Triển khai hệ thống **Tiền cọc (Deposit)**. Booster có thể cấu hình % cọc (mặc định 50%).
  - **Settlement:** Thêm logic tính "Giá thực tế" dựa trên kết quả thực (LP đạt được hoặc số trận thắng) so với tiền cọc. Xử lý các trường hợp Hoàn tiền/Thanh toán thêm.
  - **UI/UX:** Thay thế input LP Gain bằng Dropdown (Low/Medium/High Elo). Hiển thị chi tiết phân chia doanh thu (Admin Fee vs Booster Receive).

- **Customer Service Pages (`/services/lol/*`):**
  - **Net Wins:** Xây dựng trang đặt đơn cho khách hàng với logic tính giá động theo Booster đã chọn.
  - **Rank Boost:** Cập nhật trang đặt đơn Rank Boost để đồng bộ logic.
  - **Deposit Display:** Thay đổi hiển thị giá thành **"Tiền cọc"** thay vì tổng tiền, kèm tooltip giải thích quy trình thanh toán.
  - **Validation & Terms:** Thêm checkbox "Đồng ý điều khoản" và validate chặt chẽ các ô nhập liệu (ví dụ: Điểm mong muốn > Điểm hiện tại).
  - **UI Polish:** Cải thiện style Checkbox, ẩn thanh cuộn/spinner input, và tối ưu hiển thị trên Mobile.

- **Booster Dashboard Enhancements:**
  - **Calculators:** Cập nhật tất cả các công cụ tính giá (Leveling, Mastery, Promotion, Placements) để hiển thị rõ **Phí sàn** và **Thực nhận**.
  - **General Settings:** Cải thiện UI phần "Tùy chọn mở rộng" (Toggle switches, input gọn gàng).
  - **Rank Boost Config:** Chuyển đổi input LP Gain sang dạng Dropdown để dễ sử dụng hơn.

- **Architecture:**
  - Cập nhật `ServiceContext` để lưu trữ `netWinDepositPercent`.
  - Tinh chỉnh logic tính giá để xử lý cả 2 chế độ "Theo LP" và "Theo Số Trận" trong Net Wins.
