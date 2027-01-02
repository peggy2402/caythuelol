35. 2026-12-11 — Hệ Thống Sự Kiện (Sổ Cái Kế Toán Kép, Bật/Tắt Phát Động 2 Kênh) & Chuẩn Hóa Mobile UI iOS/Android

- **08:15 – 09:05 (GMT+7) — Luồng Tham Gia Sự Kiện (`listEventJoined`), Ngân Sách Tùy Chỉnh, Popup Thông Báo & Redesign Modal Admin (`563cddd` → `c06cf78`):**
  - Bổ sung trường `User.listEventJoined`, gỡ nút "Tham gia" trực tiếp trên Card trang chủ (chỉ hiện trong modal "Xem thể lệ" để người dùng đọc kỹ điều kiện trước khi tham gia) qua `useJoinedEvents.ts`.
  - Xây dựng `EventBudgetService` trích trực tiếp từ ngân sách hệ thống, hỗ trợ tùy chỉnh `budgetTotal` và giới hạn `maxSlots` cho từng sự kiện.
  - Tạo popup toàn cục `EventNotificationModal.tsx` mở trực tiếp thẻ sự kiện khi bấm thông báo sự kiện từ `NotificationDropdownPanel` hoặc `/notifications`.
  - Thiết kế lại `EventEditorModal.tsx` dùng React Portal (`document.body`), header/footer cố định và thanh cuộn tối siêu mảnh (`.sidebar-scrollbar`).

- **09:05 – 09:22 (GMT+7) — Sổ Cái Kế Toán Kép Tự Động Cho `budgetSpent` (`0cec855`):**
  - **Single Source of Truth (`backend/src/common/event-budget.service.ts`):** Khóa hoàn toàn sửa tay `Đã chi / Giải ngân`, tự động tổng hợp từ sổ cái MongoDB: `budgetSpent = orderDiscountSpent + voucherSpent + cashRewardSpent`, tự hoàn ngân sách (`reclaimedFromCancelled`) khi đơn chuyển sang `CANCELLED`/`REFUNDED`/`REJECTED`, loại trừ `PENDING_PAYMENT`, và theo dõi voucher đã phát chưa dùng (`pendingVoucherCommitted`) để chống phát lố ngân sách.
  - **Schema & Checkout (`Order.ts`, `Transaction.ts`, `order-checkout.service.ts`, `admin-cms.service.ts`):** Bổ sung 4 trường hạch toán sự kiện vào `OrderSchema.pricing`, thêm `TransactionType.EVENT_REWARD`, chuẩn hóa bất biến `deposit_amount + remaining_amount === effectiveTotalAmount` và `platform_subsidy + booster_discount === discount_amount`, chống trùng webhook SePay qua `sourceDepositTxId`, và xóa sạch trường tự tính từ client qua `sanitizeEventsForStorage()`.
  - **Đối soát Balance Sheet ↔ P&L (`admin-analytics.service.ts`):** Tách `EVENT_REWARD` khỏi tiền mặt ngân hàng `realBankDeposits` / `periodBankDeposits`, khấu trừ `periodEventCashRewards` vào `netAdminRevenue` (độ lệch kế toán kép = `0 đ`), sửa `.find()` → `.filter().reduce()`.
  - **Giao diện (`EventEditorModal.tsx`, `admin/events/page.tsx`, `wallet/page.tsx`, `admin/transactions`):** Chuyển `Đã chi / Giải ngân` sang khóa chỉ đọc kèm bảng phân tách 3 nguồn chi và hiển thị nhãn xanh `+` cho `EVENT_REWARD`.

- **09:27 – 09:56 (GMT+7) — Bật/Tắt Từng Sự Kiện Kèm Phát Động 2 Kênh (Email + Hệ Thống LeoRank) & Kiểm Định Bảo Mật Đa Vai Trò (`cf72527`):**
  - **Backend (`admin.controller.ts`, `admin-cms.service.ts`, `mail.service.ts`, `public-config.service.ts`):**
    - Thêm `POST /api/admin/events/:eventId/toggle` chuyển `ACTIVE` ↔ `ENDED`, mặc định phát đồng thời **Thông báo In-App LeoRank** (tới 100% tài khoản) và **Email toàn sàn** (lọc trùng email, chặn định dạng sai, pacing `80ms` chống rate-limit 429, link CTA URL tuyệt đối `https://...`, phân biệt giao diện Email mở lại vs tạm dừng).
    - **Bảo mật & Quyền riêng tư:** Bổ sung `escapeHtml`, `escapeHtmlWithBreaks`, `sanitizeHttpUrl` chống XSS/HTML Injection & `javascript:` trong Email; lọc bỏ toàn bộ số liệu tài chính nội bộ (`budgetTotal`, `budgetSpent`, `budgetRemaining`, `budgetBreakdown`) khỏi Public API (`/api/public/events` và `/api/public/events/:eventId`).
  - **Frontend (`admin/events/page.tsx`, `EventToggleConfirmModal.tsx`, `EventNotificationModal.tsx`, `PromotionalEventModal.tsx`, `src/lib/events.ts`):**
    - Nút gạt `Đang Bật / Đang Tắt` trên từng thẻ sự kiện mở modal xác nhận Portal kèm công tắc phát động Email & Thông báo LeoRank mặc định bật; nút **Phát Động Gửi** vẫn hoạt động ngay cả khi sự kiện đang Tắt; thêm modal xác nhận xóa chống xóa nhầm 1 chạm và khóa double-submit.
    - Hỗ trợ deep-link trực tiếp từ Email (`/#events?eventId=...&status=ENDED`), tự ẩn popup chung `PromotionalEventModal` khi mở deep-link, và luôn gọi `getPublicEventById()` trước để hiển thị đúng badge **"Đã tạm dừng"** ngay cả khi toàn bộ sự kiện đều đang tắt.
  - **Kiểm thử:** `backend/scripts/verify-event-accounting.ts` đạt **17/17 PASS (0 lỗi)**, `nest build` thành công, Frontend `tsc --noEmit` và `eslint` đạt **0 lỗi**.

- **09:57 – 13:35 (GMT+7) — Sửa Triệt Để Lỗi Sticky Bottom Bar Trôi Giữa Màn Hình Trên iOS/Android & Quét Đồng Bộ Toàn Dự Án (`f58a0f9`):**
  - **Safe-Area Viewport (`src/app/layout.tsx`):** Bổ sung `export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }` kích hoạt `env(safe-area-inset-bottom)` trên iPhone tai thỏ / iOS thanh địa chỉ nổi và Android tràn viền.
  - **Trang Đặt Dịch Vụ (`OrderSummarySidebar.tsx`, `services/[game]/[service]/page.tsx`, `CoachingBoostSection.tsx`, `AccountCredentialsSection.tsx`, `BoosterSelectionSection.tsx`, `DiscordConnectBanner.tsx`):**
    - Render Mobile Sticky Checkout Bar qua `createPortal(..., document.body)` với `pb-[max(0.75rem,env(safe-area-inset-bottom))]` và `transform-gpu`; tự ẩn khi người dùng focus bàn phím (`focusin` vào `input`/`textarea`/`select`) và khi cuộn tới nút đặt đơn thật trong Card Tóm Tắt (`IntersectionObserver`).
    - Giới hạn `xl:max-h-[calc(100dvh-7rem)]` chỉ trên Desktop, bật nút Đặt đơn ngay trong Card Tóm Tắt trên Mobile, đổi toàn bộ input/textarea mobile sang `text-base sm:text-sm` (`16px`) chặn triệt để lỗi iOS Safari tự zoom, giảm padding lồng nhau cho màn 360px, thêm `whitespace-nowrap shrink-0` cho badge (`2 Giờ học`, `GMT+7`) và giá tiền `đ`, đồng bộ nhãn Coaching.
  - **Quét & vá lỗi tương tự toàn repo:**
    - `checkout/page.tsx`: Gỡ `fixed bottom-0` bọc cả ô mã giảm giá trên mobile về luồng cuộn tự nhiên.
    - `(dashboard)/layout.tsx`, `admin/settings/page.tsx`, `FloatingSaveButton.tsx`, `CookieConsent.tsx`: Bổ sung `env(safe-area-inset-bottom)`, nâng thanh Lưu `/admin/settings` lên trên Bottom Nav Dashboard (`bottom-[calc(3.9rem+env(safe-area-inset-bottom))]`), ẩn Cookie Consent trên `/services/` & `/checkout`.
  - **Kiểm thử:** Merge sạch với 9 commit mới từ `origin/main` (`af04d1d`), Frontend `npx tsc --noEmit` đạt **0 lỗi**, `eslint` **0 lỗi**.

- **16:11 (GMT+7) — Chuẩn Hóa Quy Trình Ghi Nhật Ký & Kiểm Thử Đa Vai Trò (`AGENTS.md` & `memories.md`):**
  - Bổ sung quy tắc bắt buộc vào `AGENTS.md`: (1) Luôn kiểm thử đa vai trò theo từng ngành nghề liên quan trước khi bàn giao; (2) Tự động ghi nhật ký chi tiết kèm thời gian rõ ràng vào `memories.md` sau mỗi đợt cập nhật/sửa lỗi.
