### 2027-01-02 10:51 (GMT+7) — Bắt buộc chọn Ngân hàng & nhập đủ STK/Chủ TK khi lưu `bank_info` trong `/profile`

- **[profile/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/profile/page.tsx) & [users.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/users/users.service.ts):** Kiểm tra bắt buộc đủ 3 trường (`bankName`, `accountNumber`, `accountHolder`) ở cả Frontend và Backend khi lưu `bank_info`, tránh tình trạng khách quên chọn tên ngân hàng mà vẫn lưu được STK rỗng tên NH.
- **[admin/users/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/users/page.tsx):** Đổi fallback `NH` thành `(Chưa chọn NH)` để Admin nhận biết rõ khi dữ liệu cũ thiếu tên ngân hàng.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
