### 2026-12-22 09:53 (GMT+7) — Sửa lỗi chặn CORS khi đăng nhập từ Expo Web (`localhost:8081`), cắt logo trên đầu màn Login & vòng lặp `Require cycle`

- **Nguyên nhân:**
  1. Kiểm chứng thực tế bằng `OPTIONS https://www.leorankgg.vn/api/auth/login` với `Origin: http://localhost:8081` trả về **`HTTP 500`** do NestJS Backend Production (`backend/src/main.ts` & `chat.gateway.ts`) chỉ cho phép `leorankgg.vn` / `localhost:3000`, dẫn tới Chrome chặn CORS và app báo *"Không thể kết nối tới máy chủ LeoRank"*.
  2. `RealtimeSyncBridge.tsx` import store qua barrel `@/features/orders` tạo vòng lặp `Require cycle` với `DashboardScreen.tsx`.
  3. `LoginScreen.tsx` dùng `justifyContent: 'center'` + `paddingTop: 16` nên khi khung cảnh báo lỗi xuất hiện, logo `LR` phía trên bị đẩy lấn sát Dynamic Island / tai thỏ.
- **Thay đổi:**
  - `backend/src/main.ts` & `backend/src/modules/chat/chat.gateway.ts`: Bổ sung `isLocalExpoOrWebOrigin` cho phép `http://localhost:8081`, `http://127.0.0.1:8081`, `http://localhost:19000`, `http://localhost:19006` trên cả REST API lẫn Socket.IO.
  - `leorankmobile/src/features/notifications/components/RealtimeSyncBridge.tsx`: Import trực tiếp từ `stores/auth.store`, `stores/order.store`, `stores/wallet.store` để xóa triệt để cảnh báo `Require cycle`.
  - `leorankmobile/src/features/authentication/screens/LoginScreen.tsx`: Bỏ `justifyContent: 'center'` và tăng `paddingTop: 36` trên `scrollContent` để logo `LR` luôn hiển thị trọn vẹn bên dưới thanh trạng thái / Dynamic Island.
- **Kiểm thử:** Backend `tsc --noEmit` + `nest build` (**0 lỗi**), Mobile `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), `33/33` unit & integration tests PASS. *Lưu ý: Thay đổi CORS ở `backend/` chỉ có hiệu lực trên `https://www.leorankgg.vn` sau khi merge `dev ➔ main` để Render auto-deploy.*
