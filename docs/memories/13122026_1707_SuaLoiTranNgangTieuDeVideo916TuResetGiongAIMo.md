### 2026-12-13 17:07 (GMT+7) — Sửa lỗi tràn ngang tiêu đề Video 9:16 & tự reset giọng AI mới

- Cập nhật `src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`:
  - Thêm helper `drawFittedText()` có vùng an toàn `W - 128` (`952px`, lề 64px hai bên), tự động co cỡ chữ + xuống 2 dòng cân đối cho toàn bộ `headline` và `subline` của cả 5 cảnh — loại bỏ hoàn toàn lỗi cắt/tràn chữ ngang.
  - Gọi `stopPreview()` + reset `currentTime = 0` ngay khi tạo xong giọng đọc AI mới trong `handleGenerateAiVoice()`, đồng thời hiển thị rõ trạng thái engine (`Gemini` vs `Google TTS dự phòng`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
