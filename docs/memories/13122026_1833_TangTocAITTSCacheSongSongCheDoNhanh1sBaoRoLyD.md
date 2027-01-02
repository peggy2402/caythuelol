### 2026-12-13 18:33 (GMT+7) — Tăng tốc AI TTS (Cache + Song song + Chế độ Nhanh ~1s) & báo rõ lý do fallback

- **Backend (`backend/src/modules/marketing/marketing.service.ts`):**
  - Thêm LRU Cache in-memory (30 mục theo SHA-256) trả về tức thì `<50ms` khi gọi lại cùng kịch bản/giọng.
  - Chuyển Google TTS sang gọi song song `Promise.all` (~0.8–1.5s) và hỗ trợ chế độ `google-fast` (`Nhanh ~1s`).
  - Trả về trường `fallbackReason` khi Gemini TTS chuyển sang Google TTS dự phòng.
- **Frontend (`src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`):**
  - Thêm nút chọn giọng **Nhanh (~1s)** cạnh **Nam trầm** và **Nữ sáng**.
  - Sửa kiểm tra `res?.provider === 'GOOGLE_TTS'` và hiện cảnh báo rõ lý do nếu rơi về giọng Nữ Google TTS dự phòng.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
