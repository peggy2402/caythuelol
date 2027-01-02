### 2026-12-22 22:25 (GMT+7) — Bỏ tùy chọn Custom tự do, sửa UI tăng/giảm 20 trận, chuẩn hóa AOV (`slot-cam-acc`, `top-tuong`, `slot-cung`) & chặn Booster đặt đơn

- **Thay đổi:**
  - `ServiceUpsertModal.tsx` & `booster/services/page.tsx`: Bỏ hẳn `-- Gói Dịch Vụ Tùy Chỉnh Khác --` khỏi dropdown (chỉ dùng bộ mẫu dịch vụ chuẩn theo từng game).
  - `CustomServiceSection.tsx` & `service-slug.ts`: Chuyển ô nhập số lượng sang `type="text" inputMode="numeric"` (xóa mũi tên trắng mặc định của trình duyệt), hiển thị preset lên tới `20 trận` / `24 giờ`, ép `maxQuantity >= 20` cho chế độ Trận (tránh kẹt `1 đến 1` từ bản lưu cũ), ẩn `Chế Độ / Xếp Hạng` ở `slot-cam-acc` (mặc định Đấu Rank), đổi chế độ `top-tuong` thành **Đấu Hạng** & **Đấu Đỉnh**, và ép `requireChampionSelect = false` cho `keo-rank`, `slot-cam-acc`, `slot-cung` (chỉ bật cho `top-tuong`).
  - `src/app/services/[game]/[service]/page.tsx` & `OrderSummarySidebar.tsx` & `ServiceSeoGuideAndFaq.tsx`: Tắt addon `Chơi cùng Booster (Duo)` cho `slot-cam-acc`, ẩn dòng `Loại tài khoản` ở sidebar khi `isDuoIngameCustom`, sửa nhãn `Tên Ingame (Tên nhân vật)` cho AOV, sửa tiêu đề FAQ dùng `displayServiceTitle`.
  - **Chống Booster tự đặt / đặt chéo đơn Booster khác:** Thêm kiểm tra `user.role === UserRole.BOOSTER` tại `backend/src/modules/orders/services/order-checkout.service.ts` (`ForbiddenException`) và `handlePlaceOrder` ở Frontend.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).
