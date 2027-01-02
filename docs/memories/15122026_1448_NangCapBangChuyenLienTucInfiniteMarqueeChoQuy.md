### 2026-12-15 14:48 (GMT+7) — Nâng cấp băng chuyền liên tục (Infinite Marquee) cho quyền lợi VIP Pass trên Mobile

- **`src/components/home/VipMembershipBanner.tsx`:** Chuyển carousel bước nhảy sang băng chuyền chạy ngang liên tục vô tận 60fps (`@keyframes vipBenefitsMarquee`, `translate3d(-50%, 0, 0)`, 26s/vòng) với hiệu ứng mờ 2 mép (`mask-image`), tự tạm dừng khi chạm giữ/hover và tôn trọng `prefers-reduced-motion`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
