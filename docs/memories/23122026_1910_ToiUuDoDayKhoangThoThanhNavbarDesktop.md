### 2026-12-23 19:10 (GMT+7) — Tối ưu độ dày & khoảng thở thanh Navbar Desktop (`src/components/Navbar.tsx`)

- **Nguyên nhân:** Toàn bộ cụm Nav Links + Actions nằm chung trong 1 flex container bên phải nên bị dồn sát vào logo `LEORANK`, đồng thời chiều cao `h-20` (80px) và pill tài khoản không giới hạn chiều rộng tên tạo cảm giác thanh menu dày, chật chội.
- **Thay đổi:**
  - Giảm chiều cao thanh `header` xuống `h-16` (`64px`) thanh thoát hơn.
  - Tách bố cục Desktop thành 3 cụm rõ ràng (`Logo` trái — `Nav Links` căn giữa `flex-1 justify-center` — `Language / Bell / User Pill` phải), tạo khoảng thở thoáng đãng hai bên.
  - Thu gọn User Pill (`px-2.5 py-1`, avatar `h-7 w-7`, `max-w-[115px] truncate` cho `username`).
- **Kiểm thử:** `npx tsc --noEmit` PASS (0 lỗi).
