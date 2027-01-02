### 2026-12-24 14:37 (GMT+7) — Fix nút Copy trên Mobile & Responsive Bàn cờ 4×7 không bị cắt ngang (`/tft/comps`)

- **[TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx):** Đưa nút Copy mã đội hình (`<Copy />`) lên góc trên bên phải cạnh mũi tên mở rộng trên Mobile (`lg:hidden`) để không bị đẩy lệch khỏi `grid-cols-4`, giữ nguyên vị trí bên phải trên Desktop (`hidden lg:flex`).
- **[TftHexBoard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftHexBoard.tsx):** Bỏ `min-w-[320px]`, dùng `w-full max-w-[440px] mx-auto` với `gap-0.5 sm:gap-1.5` để cả 7 cột lục giác tự co giãn vừa khít 100% trên màn hình Mobile 360px–430px mà không bị cắt mép.
- **Kiểm thử:** `npx tsc --noEmit`.
