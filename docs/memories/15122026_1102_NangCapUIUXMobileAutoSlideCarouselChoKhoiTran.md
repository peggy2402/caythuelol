### 2026-12-15 11:02 (GMT+7) — Nâng cấp UI/UX Mobile Auto-Slide Carousel cho khối `LeoRank VIP Pass` trang chủ

- **`src/components/home/VipMembershipBanner.tsx`:**
  - Chuyển 6 khối quyền lợi VIP trên Mobile (`< sm`, Android & iOS) từ danh sách xếp dọc dài sang **Carousel trượt ngang tự động (`overflow-x-auto snap-x snap-mandatory`, `w-[84%] max-w-[310px] snap-center`)** hiển thị mép thẻ kế tiếp để gợi ý vuốt ngang tự nhiên.
  - **Auto-Slide thông minh (`3.5s`/lần):** Chỉ dùng `container.scrollTo({ left, behavior: 'smooth' })` (tuyệt đối không dùng `scrollIntoView` tránh kéo nhảy trang dọc), tự tạm dừng khi người dùng chạm/vuốt (`touchstart`/`pointerdown`, tự chạy lại sau `4.5s`), tự dừng khi ra khỏi màn hình (`IntersectionObserver`) hoặc khi ẩn tab (`document.visibilityState`), tôn trọng `prefers-reduced-motion`, kèm chỉ báo pill dot tương tác, bộ đếm `01 / 06` và nút chuyển `<ChevronLeft />` / `<ChevronRight />`.
  - Tối ưu khoảng thở & mật độ Mobile `360px–430px` (`px-3.5 sm:px-6`, `p-5 sm:p-8 md:p-12`, giá `whitespace-nowrap tabular-nums`, nút CTA full-width `w-full sm:w-auto`, đồng bộ động `discountPercent%`), giữ nguyên lưới 2 cột chuẩn cho Tablet & Desktop (`sm+`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npx eslint src/components/home/VipMembershipBanner.tsx` (0 lỗi, 0 cảnh báo).
