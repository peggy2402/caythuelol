### 2026-12-13 18:51 (GMT+7) — Sửa lỗi cache đè giọng Google TTS dự phòng lên key giọng Nam/Nữ Gemini

- Sửa `backend/src/modules/marketing/marketing.service.ts`:
  - Không lưu cache khi `GOOGLE_TTS` là kết quả fallback (chỉ cache khi `provider === 'GEMINI_TTS'` hoặc người dùng chủ động chọn `google-fast`).
  - Tăng timeout Gemini TTS từ `22s` lên `45s` để tránh bị ngắt sớm với kịch bản 5 cảnh dài (~400 ký tự).
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).
