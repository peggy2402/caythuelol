### 2026-12-19 23:35 (GMT+7) — Sửa badge `Chuẩn 0%` chạm viền thẻ `20 - 24 LP` trong `LpGainSection.tsx`

- **Vấn đề:** Trên tablet/desktop (`sm:grid-cols-4` trong cột `xl:col-span-7`), badge `Chuẩn 0%` nằm cạnh `20 - 24 LP` bị chật nên đụng sát vào viền phải bo góc của thẻ.
- **Thay đổi (`src/app/services/[game]/[service]/components/sections/LpGainSection.tsx`):**
  - Hiển thị đồng bộ `0%` (khớp với `-10%`, `+10%`, `+15%`) trên mọi kích thước màn hình, tinh chỉnh `p-2.5 sm:p-3` và `text-[13px]` kèm `overflow-hidden` để thẻ luôn thoáng và không bao giờ chạm viền.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
