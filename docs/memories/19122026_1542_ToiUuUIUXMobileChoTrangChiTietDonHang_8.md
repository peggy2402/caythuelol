### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
