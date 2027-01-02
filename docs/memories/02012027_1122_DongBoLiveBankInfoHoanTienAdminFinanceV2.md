# Đồng bộ live `profile.bank_info` cho hoàn tiền tại `/admin/finance-v2`
**Thời gian:** 02/01/2027 11:22 (GMT+7)

## Nguyên nhân
- Đơn `#BK-FKPB7R` (`@Hoostu`) bị kẹt snapshot `customerBankInfo = "Chờ khách cung cấp"` tại thời điểm hủy đơn (lúc khách chưa có STK).
- Sau đó khách cập nhật `accountNumber` & `accountHolder` nhưng `bankName` bị để trống (`""`), nên logic sync trong `UsersService.updateBankInfo` bỏ qua (`if (bankName && accountNumber && accountHolder)`), đồng thời `getAdminPayoutsAndRefunds()` chỉ đọc snapshot cũ mà không đọc live `customerId.profile.bank_info`.

## Thay đổi
- [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts):
  - `getAdminPayoutsAndRefunds()`: Populate `customerId` kèm `profile.bank_info`, merge dữ liệu live vào `customerBankInfo` khi snapshot đang là `'Chờ khách cung cấp'`/`'Chưa có tên NH'`/rỗng (nếu đã có `accountNumber`/`accountHolder` mà thiếu `bankName`, hiển thị `'Chưa có tên NH — <STK> — <Chủ TK>'` thay vì gộp chung `'Chờ khách cung cấp'`).
  - `remindCustomerRefundBankInfo()`: Tùy biến nội dung email nhắc bổ sung nếu khách đã có STK nhưng thiếu **Tên ngân hàng**.
- [users.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/users/users.service.ts): Mở rộng điều kiện `$or` khi đồng bộ `refundTransactionModel.updateMany` (bắt cả `'Chưa có tên NH'`, `''`, và `accountHolder: 'Chờ khách cung cấp'`).
- [admin/finance-v2/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/finance-v2/page.tsx): Thêm nút Copy nhanh STK bên cạnh dòng thông tin ngân hàng và giữ nút `Nhắc cập nhật STK (Email)` khi còn thiếu bất kỳ trường nào (`bankName`, `accountNumber`, `accountHolder`).

## Kiểm thử
- `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.
