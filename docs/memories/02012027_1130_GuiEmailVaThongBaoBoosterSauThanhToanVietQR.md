# Khôi phục gửi Email & Thông báo cho Booster/Khách sau khi thanh toán VietQR (Mô hình B)
**Thời gian:** 02/01/2027 11:30 (GMT+7)

## Nguyên nhân
- Khi bật Mô hình B (`isV2 = true`), `OrderCheckoutService.createOrder()` trả về sớm sau khi tạo VietQR PaymentIntent (vì khách chưa thanh toán), bỏ qua khối gửi email và thông báo.
- Khi khách thanh toán thành công qua VietQR (`WebhooksService` ➔ `FinanceV2Service.applyPaidOrderPaymentToOrder()`), hệ thống chỉ cập nhật trạng thái đơn sang `PAID`/`APPROVED` và phát socket `broadcastBoosterJobsUpdated`, **không gọi** `MailService` hay `NotificationsService`, khiến Booster được chỉ định (như `caohungvt2011`) và khách hàng không nhận được email/thông báo.

## Thay đổi
- [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts):
  - Bổ sung `dispatchInitialPaidOrderNotifications(order, isQuoteAccepted)` được gọi ngay sau khi `applyPaidOrderPaymentToOrder()` hoàn tất thanh toán ban đầu (`PENDING_PAYMENT ➔ PAID` hoặc `QUOTE_SUBMITTED ➔ APPROVED`).
  - Gửi email xác nhận cho Customer (`sendCustomerOrderSuccessNotification`), gửi email + In-App/Push notification cho Booster được chỉ định (`sendNewOrderNotification` + `notifyUser`), hoặc broadcast tới các Booster phù hợp tựa game trên Sàn việc làm (`notifyUsers` + `sendMarketplaceOrderNotification` theo batch 5).
- [mail.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/common/mail.service.ts): Thêm tham số tùy chọn `orderCodeOverride` cho `sendNewOrderNotification` để hiển thị đúng mã đơn `BK-...` thay vì 6 ký tự cuối của ObjectId.

## Kiểm thử
- `npx --prefix backend tsc --noEmit` & `npm --prefix backend run build`.
