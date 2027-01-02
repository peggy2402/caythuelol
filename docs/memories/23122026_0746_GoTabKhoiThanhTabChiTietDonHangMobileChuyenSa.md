### 2026-12-23 07:46 (GMT+7) — Gỡ tab `Chat` khỏi thanh tab Chi tiết Đơn hàng Mobile & chuyển sang Popup Chat mở từ nút nổi (FAB) đồng bộ Web Mobile

- **Thay đổi (`leorankmobile/src/features/chat/screens/OrderDetailScreen.tsx`):**
  - Bỏ tab `Chat (N)` khỏi thanh tab trên cùng, giữ đúng 2 tab gọn gàng như Web Mobile: **`Thông tin đơn hàng`** và **`Tiến độ & Trận đấu (N)`**.
  - Chuyển khung Chat realtime sang **Bottom Sheet / Modal tối hiện đại** mở tức thì khi chạm nút **Floating Blue Chat FAB** góc dưới phải (có nút đóng `X`, chạm vùng nền để đóng, và tự động mở nếu điều hướng từ thông báo `tab=chat`).
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **40/40** unit & integration tests PASS, Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.
