### 2026-12-24 08:28 (GMT+7) — Sửa lỗi cắt mất nửa icon Mở khóa (`Unlock`) trên trang Meta ĐTCL (`/tft/comps`)

- **Nguyên nhân:** Container danh sách tướng trong [TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx#L870) dùng `sm:overflow-x-auto` nhưng thiếu padding ngang, khiến badge `-top-1.5 -left-1.5` của tướng đầu tiên (như Mordekaiser, Vladimir) bị cắt mất nửa bên trái theo biên scrollport.
- **Thay đổi:** Bổ sung `px-2 -mx-2 pt-3.5 pb-1` để mở rộng vùng hiển thị cho badge mà vẫn giữ thẳng hàng lề trái/phải với bố cục thẻ.
- **Kiểm thử:** `npx tsc --noEmit` PASS (0 lỗi).
