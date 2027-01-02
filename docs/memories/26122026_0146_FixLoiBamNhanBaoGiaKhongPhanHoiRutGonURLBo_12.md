### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
