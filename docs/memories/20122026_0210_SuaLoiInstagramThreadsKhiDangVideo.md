### 2026-12-20 02:10 (GMT+7) — Sửa lỗi Instagram (`Media ID is not available`) & Threads (`The requested resource does not exist`) khi đăng video

- **Nguyên nhân:** `publishToInstagram` và `publishToThreads` trước đó chỉ poll tối đa `45s` (`9 x 5s`), và khi hết 45s mà Meta vẫn đang xử lý video (`IN_PROGRESS`) thì vòng lặp tự thoát và gọi thẳng `media_publish` / `threads_publish`, dẫn tới 2 lỗi trên (hoặc do Meta vừa `FINISHED` nhưng chưa đồng bộ xong).
- **Thay đổi (`backend/src/modules/marketing/marketing.service.ts`):**
  - Tăng thời gian poll container video lên tối đa **`120s` (`24 x 5s`)**; nếu hết 120s vẫn chưa `FINISHED` thì báo lỗi rõ ràng thay vì gọi publish sớm.
  - Bổ sung cơ chế **retry tối đa 3 lần (cách nhau 4s)** ở bước `media_publish` (Instagram) và `threads_publish` (Threads) khi gặp lỗi đồng bộ tức thời (`Media ID is not available` / `The requested resource does not exist`).
- **Kiểm thử:** `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
