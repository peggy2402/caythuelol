### 2026-12-15 16:51 (GMT+7) — Hiển thị Toast "Sắp ra mắt" cho nút App Store & Google Play

- **`src/components/common/MobileAppStoreBadges.tsx`:** Thay tạm hành động mở link ngoài trên cả 2 nút **App Store** và **Google Play** (dùng chung cho `EsportsFooter.tsx` và `/download`) bằng `toast.info` của `sonner` thông báo ứng dụng LEORANK GG đang được phát triển và sẽ sớm có mặt trên nền tảng tương ứng.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
