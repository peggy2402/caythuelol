# Bảo vệ `/api/tft/academy` bằng JWT & Nâng cấp Drag-Drop, Lọc Tộc/Hệ, Augment Picker Modal trên `/tft/builder`
**Thời gian:** 02/01/2027 19:22 (GMT+7)

## Thay đổi
- **Bắt buộc đăng nhập ([api/tft/academy/route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/academy/route.ts)):**
  - Kiểm tra JWT (`Authorization: Bearer` hoặc cookie `token`, kiểm tra `exp` và `JWT_SECRET` nếu có), trả `401` nếu chưa đăng nhập, kèm header `Cache-Control: private, no-store`.
  - Cập nhật [TftAcademySection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftAcademySection.tsx), [tft/comps/[slug]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/tft/comps/[slug]/page.tsx) và [TftTeamBuilder.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTeamBuilder.tsx) gửi kèm `Authorization: Bearer` và hiển thị màn hình yêu cầu đăng nhập khi chưa có token.
- **Nâng cấp `/tft/builder` ([TftTeamBuilder.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTeamBuilder.tsx)):**
  - **Kéo thả (Drag & Drop):** Kéo tướng từ kho vào ô lục giác, kéo đổi vị trí giữa các ô trên bàn cờ 4×7, và kéo trang bị thả trực tiếp lên tướng.
  - **Lọc Tộc / Hệ tương tác:** Bấm vào Tộc/Hệ ở cột trái để làm mờ các tướng/trang bị không liên quan, chỉ giữ sáng tướng & ấn cùng Tộc/Hệ.
  - **Bảng chọn Lõi Công Nghệ (Augment Picker Modal):** Bấm vào ô Lõi Công Nghệ ở cột phải để mở modal tìm kiếm, lọc theo bậc (`Bạc / Vàng / Kim cương`), vòng (`2-1 / 3-2 / 4-2`), xem mô tả chi tiết khi hover và chọn tối đa 8 lõi.
  - **Reset tiêu đề khi Nhập Team Code / Xóa bàn cờ:** Đổi sang `BUILDER: Đội hình từ Team Code` / `Đội hình tùy chỉnh` thay vì giữ tên bài cũ.

## Kiểm thử
- `npx tsc --noEmit` **PASS**.
