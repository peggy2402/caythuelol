### 2026-12-13 21:45 (GMT+7) — Sửa phát âm `Leo` (bị đọc thành "li ô") sang chữ thường `leo` tiếng Việt

- Cập nhật `backend/src/modules/marketing/marketing.service.ts` và `src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`: đổi `Leo rank di di` → `leo rank di di` và thêm rule `\bleorank\b` → `leo rank` để TTS đọc đúng động từ tiếng Việt "leo".
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
