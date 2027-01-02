20. 2026-03-08 — Booster Job Market (Sàn việc làm)

- **Feature:** Xây dựng trang "Tìm việc" (`/booster/jobs`) cho phép Booster xem danh sách đơn hàng đang chờ (`PAID` & chưa có Booster).
- **API:**
  - `GET /api/boosters/jobs`: Lấy danh sách đơn hàng khả dụng (Status: PAID, Booster: null).
  - `POST /api/orders/[id]/confirm`: API để Booster nhận đơn. Logic kiểm tra giới hạn đơn đang chạy (Max 3) và cập nhật trạng thái sang `APPROVED`.
- **UI:**
  - **Job Cards:** Hiển thị thông tin tóm tắt: Loại dịch vụ, Rank hiện tại/mong muốn, Server và Thu nhập dự kiến.
  - **Interaction:** Nút "Nhận Đơn" có xử lý loading và error handling (nếu đơn đã bị người khác nhận).
  - **Empty State:** Giao diện thân thiện khi không có đơn hàng nào.
