### 2026-12-18 09:16 (GMT+7) — Nâng cấp toàn diện UI/UX trang hồ sơ Booster (`/b/[username]`) đa thiết bị & sửa bug chọn game trên Modal thuê

- **Thay đổi:**
  - `src/app/b/[username]/page.tsx`:
    - Loại bỏ 3 nhãn "Đã xác thực" trùng lặp, gom còn 1 huy hiệu duy nhất **Đã xác thực • {Tier}** trên ảnh bìa.
    - Đồng nhất hàng Avatar + Tên Booster giữa Mobile & Desktop, bỏ lặp `@username` khi trùng tên hiển thị, tách riêng khung **Lịch làm việc** có icon `<Clock />` (không còn dấu `•` bị rơi dòng).
    - Nén khối **Tiêu chuẩn vận hành** thành lưới **2×2 gọn gàng** để toàn bộ sidebar sticky vừa khít màn hình laptop 1280×720 / macOS / Windows mà không bị khuất.
    - Đồng bộ bảng màu Dark Gaming (Blue/Cyan/Emerald) thay cho điểm nhấn xanh chuối `#CCFF00` lệch tông; sửa khối **Phong độ (30d)** hiển thị trung thực khi 0 trận thay vì hiện thanh `100%` giả; thêm `overflow-x-clip` & `pb-[env(safe-area-inset-bottom)]` cho iOS/Android.
  - `src/components/BoosterProfileHeaderActions.tsx`: Cân bằng chiều cao 4 ô thống kê KPI (không rớt dòng `đơn`/`lượt`), thêm hàng nút phụ 2 cột **Yêu thích** + **Chia sẻ** (touch target `>= 40–44px`), và sửa bug hardcode `gameId: 'LOL'` khi bấm **THUÊ NGAY** bằng `defaultGameId` theo tựa game thực tế của Booster.
  - `src/components/BoosterGameSelectorModal.tsx`: Ẩn hoàn toàn thanh lọc thể loại khi Booster chỉ có 1 tựa game (và chỉ hiện các thể loại thực sự có game khi nhiều game, bỏ tab rỗng & bỏ lặp `Có dịch vụ (1)` / `Tất cả (1)`); bung full-width gọn đẹp cho Booster 1 game thay vì để trống 50% bên phải; hiển thị trực tiếp tên các gói dịch vụ đang mở thay vì nhãn thừa `Trình độ: Đã xác thực`.
  - `src/components/BoosterReviewList.tsx`: Bỏ `min-h-[460px]` cố định gây khoảng trống khổng lồ khi chưa có đánh giá, chuyển sang empty state gọn gàng & cuộn mượt khi có nhiều nhận xét.
  - `src/components/BoosterProfileRightSection.tsx` & `src/components/HireBoosterModal.tsx`: Sửa bug bấm vào thẻ tựa game thứ 2 (VD: Valorant) nhưng Modal thuê vẫn luôn mở game đầu tiên bằng prop `initialGameId`, đồng thời sửa `useEffect` deps để người dùng vẫn tự do chuyển tab game bên trong Modal.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx eslint` trên cả 6 file đã sửa (0 lỗi, 1 warning `<img>` giữ cho banner `.gif` động). Chưa test trực tiếp trên Chrome thật do remote debugging đang tắt.
