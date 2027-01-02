# Antigravity & Agent Coding Standards for LEORANK

## 🚨 BẮT BUỘC: TUYỆT ĐỐI KHÔNG DÙNG HỘP THOẠI MẶC ĐỊNH CỦA TRÌNH DUYỆT (STRICT NO BROWSER NATIVE DIALOGS)

Tất cả các AI Agent, Subagent và lập trình viên khi làm việc trong dự án này **TUYỆT ĐỐI KHÔNG ĐƯỢC PHÉP** sử dụng:
- ❌ `window.confirm(...)` hoặc `confirm(...)`
- ❌ `window.alert(...)` hoặc `alert(...)`
- ❌ `window.prompt(...)` hoặc `prompt(...)`

### Lý do:
- Các hộp thoại mặc định của trình duyệt (`alert`, `confirm`) là giao diện thô cứng của hệ điều hành, làm vỡ hoàn toàn phong cách UI/UX Dark Gaming hiện đại (Cyberpunk / Glassmorphism / Neon Accent) của LeoRank.
- Gây cảm giác thiếu chuyên nghiệp, nghiệp dư cho người dùng.

---

## ✅ QUY TẮC THAY THẾ CHUẨN MỰC

### 1. Thông báo trạng thái (Alerts, Notification, Feedback)
- **Luôn dùng:** `sonner` (`toast.success()`, `toast.error()`, `toast.info()`, `toast.warning()`).

### 2. Hộp thoại xác nhận (Confirm Dialog / Modals)
- **Luôn dùng:** Custom Modal / Dialog Component (sử dụng `@/components/ui/dialog` hoặc `@/components/ui/confirm-modal` hoặc React Portal với Tailwind CSS & Framer Motion).
- **Tiêu chuẩn thiết kế cho mọi Confirmation Modal:**
  1. **Backdrop:** Nền tối có làm mờ kính (`bg-black/80 backdrop-blur-md`).
  2. **Card Container:** Viền bo góc lớn (`rounded-2xl`), viền sáng nhẹ (`border border-zinc-800`), hiệu ứng đổ bóng sâu (`shadow-2xl`).
  3. **Biểu tượng nhận diện (Icon Badge):** Đặt trong khung tròn hoặc bo góc mềm với màu sắc ngữ cảnh:
     - Thao tác nguy hiểm (Xóa, Hủy vĩnh viễn): Màu Đỏ (`rose-500` / `red-500`).
     - Thao tác cảnh báo / Rút khiếu nại / Hoàn tác: Màu Vàng Hổ Phách (`amber-500`).
     - Thao tác xác nhận thường / Duyệt: Màu Xanh Lục (`emerald-500`) hoặc Xanh Dương (`cyan-500`).
  4. **Nội dung rõ ràng:** Tiêu đề đậm (font-extrabold), giải thích hậu quả của hành động, kèm hộp thông tin chi tiết (nếu có tiền bạc / quyền lợi).
  5. **Nút bấm kép (Dual Action Buttons):**
     - Nút Hủy: Nền trong suốt hoặc xám mờ (`text-zinc-400 hover:text-white`).
     - Nút Xác nhận: Nút chính có màu nhấn ngữ cảnh tương ứng, tích hợp hiệu ứng xoay tải (`<Loader2 className="animate-spin" />`) khi đang thực thi API.

---

## 🎨 TIÊU CHUẨN UI/UX CHUNG
- Mọi modal phải có khả năng đóng bằng phím `ESC` hoặc bấm ra ngoài overlay (khi không ở trạng thái loading).
- Không để layout bị giật/nhảy khi modal mở (sử dụng Portal gắn vào `document.body`).

---

## 🚨 BẮT BUỘC: TUYỆT ĐỐI KHÔNG DÙNG EMOJI LÀM ICON GIAO DIỆN (STRICT NO EMOJI AS UI ICONS)

Tất cả các AI Agent, Subagent và lập trình viên khi code giao diện (UI/UX) trong dự án LeoRank **TUYỆT ĐỐI KHÔNG ĐƯỢC PHÉP** sử dụng ký tự Emoji Unicode để làm icon giao diện (ví dụ: `🔒`, `🎮`, `⚡`, `🏆`, `🎯`, `👑`, `🛡️`, `✅`, `❌`, `🔥`, `⚠️`, `⚙️`, v.v.).

### Lý do:
1. **Thiếu chuyên nghiệp & nghiệp dư:** Ký tự emoji có phong cách đồ họa hoạt hình ngẫu nhiên của từng hãng hệ điều hành (Apple, Google, Microsoft, Samsung đều render emoji khác hẳn nhau), làm vỡ vụn giao diện Cyberpunk / Dark Gaming hiện đại của LeoRank.
2. **Không đồng bộ layout:** Emoji có line-height và baseline khác biệt giữa các trình duyệt/thiết bị, gây hiện tượng lệch dòng, nhảy layout hoặc vỡ padding/alignment.
3. **Không tùy biến được màu sắc & hiệu ứng:** Emoji là ảnh bitmap/color glyph cố định, không thể đổi màu theo theme, hover state, neon glow hay tailwind utility classes (`text-amber-400`, `text-emerald-400`, v.v.).

### ✅ QUY TẮC THAY THẾ CHUẨN MỰC:
**LUÔN LUÔN sử dụng icon vector SVG từ thư viện `lucide-react`**:
- `🔒` ➔ `<Lock size={12-16} className="..." />`
- `🎮` ➔ `<Gamepad2 size={13-16} className="..." />`
- `⚡` ➔ `<Zap size={14-16} className="..." />`
- `🏆` ➔ `<Trophy size={14-16} className="..." />`
- `🎯` ➔ `<Target size={14-16} className="..." />`
- `👑` ➔ `<Crown size={14-16} className="..." />`
- `🛡️` ➔ `<Shield size={14-16} className="..." />`
- `✅` ➔ `<CheckCircle2 size={14-16} className="..." />`
- `❌` ➔ `<XCircle size={14-16} className="..." />`
- `⚠️` ➔ `<AlertTriangle size={14-16} className="..." />`
- `🔄` ➔ `<RefreshCw size={14-16} className="..." />`
- `🔥` ➔ `<Flame size={14-16} className="..." />`

Tất cả icon phải có kích thước rõ ràng (`size={...}`) và màu sắc đồng bộ bằng class Tailwind (`text-zinc-400`, `text-amber-400`, `text-emerald-400`, `text-blue-500`, `shrink-0`).

---

## 🌐 BẮT BUỘC: KIẾN TRÚC ĐA TỰA GAME ALL-TO-ALL (STRICT MULTI-GAME ALL-TO-ALL ARCHITECTURE)

LeoRank là nền tảng đa tựa game (**Multi-Game Boosting Platform**), **KHÔNG PHẢI** website chỉ làm cho Liên Minh Huyền Thoại. Mọi tính năng, API, cơ sở dữ liệu và giao diện (UI/UX) bắt buộc phải tuân thủ mô hình **All-to-All (N-to-N)**:

### 1. Quan hệ All-to-All bắt buộc
1. **1 Tựa Game ➔ N Dịch Vụ:** Mỗi tựa game (`LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`, và các game mở rộng trong tương lai) có cấu hình dịch vụ, hệ thống bậc Rank/Tier, đơn vị điểm (`LP`, `RR`, `Sao`, `Điểm`), máy chủ, vai trò (Lane/Role) và danh sách Tướng/Đặc vụ hoàn toàn riêng biệt.
2. **1 Booster ➔ N Tựa Game ➔ N Dịch Vụ:** Một Booster có thể đăng ký và kích hoạt cày nhiều tựa game khác nhau cùng lúc; mỗi tựa game Booster có bảng giá, bậc rank tối đa, chuyên môn/vị trí sở trường và dịch vụ riêng.
3. **1 Khách hàng (Customer) ➔ N Đơn hàng thuộc N Tựa Game & N Dịch Vụ:** Một khách hàng có thể đặt đồng thời nhiều đơn của nhiều tựa game và nhiều loại dịch vụ khác nhau. Các màn hình danh sách (`/orders`, `/booster/my-orders`, `/admin/orders`, `/admin/disputes`, `/booster/jobs`) phải luôn hiển thị rõ **Tựa Game + Tên Dịch Vụ**, hỗ trợ **lọc theo tựa game**, và định dạng đúng thuật ngữ theo từng game của đơn đó.

### 2. Nguyên tắc thiết kế UI/UX Multi-Game
- **Tuyệt đối không hardcode thuật ngữ/dữ liệu của 1 game duy nhất** áp đặt lên toàn hệ thống:
  - ❌ Không hiện `Top / Rừng / Mid / AD / SP` cho Booster chơi **Valorant** hoặc **TFT** (Valorant dùng `Duelist / Initiator / Controller / Sentinel`; TFT dùng phong cách chiến thuật `Flex Meta / Fast 8-9 / Reroll`).
  - ❌ Không hiện `Tướng`, `LP`, `OP.GG` cho đơn **Valorant** (phải dùng `Đặc vụ (Agent)`, `RR`, `Tracker.gg`, và giữ tên Rank tiếng Anh chuẩn như `Diamond 3`, `Ascendant 1`).
  - ❌ Không hiển thị nhãn `Đã cọc` cho các gói thanh toán đủ 100% (như `RANK_BOOST`).
- Mọi component hiển thị thông tin chuyên môn, hồ sơ Booster, đơn hàng hoặc bộ lọc đều phải **đọc động từ `gameCode`** và có cấu trúc mở rộng được khi thêm tựa game mới.

---

## 🧩 QUY TẮC TÁI SỬ DỤNG WIDGET / COMPONENT & MOBILE-FIRST UX
- Luôn ưu tiên sử dụng các component dùng chung đã có:
  - Điều hướng quay lại: `@/components/BackButton`
  - Thông báo nhanh (Toast): `sonner` và `@/lib/toast-notification`
  - Hộp thoại xác nhận: `@/components/ui/confirm-modal` và `@/components/ui/dialog`
  - Phóng to ảnh: `@/components/ui/ImageLightbox`
- Trên thiết bị di động (`< md`), các khu vực nội dung dài như **Thông báo (`/notifications`)** phải chuyển sang trang riêng có `<BackButton />` thay vì popup dropdown chật hẹp che khuất màn hình.
- Tách biệt rõ các section UI phức tạp thành component con trong thư mục `components/` và tách state/API logic dài thành custom hooks trong `hooks/`.

---

## 🔍 BẮT BUỘC: KIỂM THỬ ĐA VAI TRÒ TRƯỚC KHI BÀN GIAO (MULTI-ROLE ZERO-DEFECT QA)
Sau khi hoàn tất bất kỳ tính năng mới hoặc bản sửa lỗi nào, AI Agent **BẮT BUỘC** phải đóng vai các chuyên môn liên quan để rà soát và kiểm thử triệt để, không để sót lỗi dù nhỏ nhất:
- **Tài chính / Kế toán (CPA):** Đối chiếu công thức tiền, làm tròn VND, hoàn/hủy giao dịch, tách bạch tiền thật và khuyến mãi, đảm bảo sai lệch `0 đ`.
- **Bảo mật (Security Auditor):** Kiểm tra phân quyền RBAC, lọc dữ liệu nội bộ khỏi Public API, chống XSS/HTML Injection (email & UI), chống sửa tay số liệu tự tính từ client, chống gửi trùng/double-submit.
- **Trải nghiệm đa thiết bị & đa hệ điều hành (BẮT BUỘC — PC Desktop / Laptop / Tablet / Mobile trên Windows, macOS, Android, iOS):** Mọi lần chỉnh sửa hoặc xây dựng UI/UX đều **bắt buộc** phải xử lý đồng bộ toàn bộ từ PC (`1440px+`), Laptop/MacBook (`1024px–1280px`), Tablet (`768px`) đến Mobile (`360px–430px`) trên đủ 4 hệ điều hành **Windows, macOS, Android, iOS**. Tuân thủ chuẩn `responsive-design-system`: `viewportFit: 'cover'`, `100dvh`, `env(safe-area-inset-bottom)`, `text-base` (`16px`) cho toàn bộ `<input>`/`<select>`/`<textarea>` mobile tránh iOS Safari auto-zoom, React Portal cho modal & sticky bar, `custom-dark-scrollbar` / `no-scrollbar` (tránh thanh cuộn trắng thô trên Windows), touch target tối thiểu `40–44px` và không phụ thuộc hoàn toàn vào `:hover` trên màn hình cảm ứng.
- **Kỹ thuật, Biên dịch & Debug triệt để:** Sau khi code xong bắt buộc chạy kiểm thử tự động liên quan, rà soát lỗi UI/UX & logic biên, debug đến khi đạt chuẩn mới bàn giao; chạy `npx tsc --noEmit` (Frontend & Backend), `nest build` (khi sửa Backend) và `eslint` trên file đã sửa trước khi báo cáo kết quả. Báo cáo trung thực phạm vi đã kiểm thử và phần nào chưa thể chạy thực tế (nếu có).

---

## 📝 BẮT BUỘC: TỰ ĐỘNG CẬP NHẬT NHẬT KÝ VÀO `docs/memories/` & `docs/memories.md`
Mỗi khi thêm tính năng, nâng cấp kiến trúc hoặc sửa lỗi xong, AI Agent **BẮT BUỘC** phải tự động cập nhật nhật ký:
1. Tạo file nhật ký mới trong `docs/memories/` theo định dạng **`DDMMYYYY_HHMM_TOPIC.md`** (ví dụ `02012027_0940_FixUIAdmin.md`), ghi rõ **ngày & khung giờ cụ thể (`HH:mm GMT+7`)**, tóm tắt thay đổi theo từng module/file chính, quyết định kỹ thuật, commit hash (nếu đã commit) và kết quả kiểm thử.
2. Cập nhật dòng `Last updated: YYYY-MM-DD HH:mm (GMT+7)` và thêm link file mới vào đầu danh sách trong `docs/memories.md`.

---

## 🛡️ BẮT BUỘC: QUY TẮC GIT BRANCHING & BẢO VỆ PRODUCTION (STRICT PRODUCTION PROTECTION)

Nhánh `main` đang kết nối Auto-Deploy trực tiếp tới **Production (Vercel & Render)**. Tất cả AI Agent và thành viên trong team **BẮT BUỘC** tuân thủ:

1. **Tự động đẩy lên nhánh `dev` sau khi hoàn thiện & tuyệt đối không tự ý `git push origin main`:**
   - Mọi hoạt động lập trình, sửa lỗi, nâng cấp tính năng mặc định thực hiện trên nhánh **`dev`** hoặc nhánh tính năng tách từ `dev` (`feat/<tên>-<tính-năng>`, `fix/<tên>-<lỗi>`).
   - Nếu đang đứng ở nhánh `main` trước khi bắt đầu sửa code, AI Agent phải chủ động chuyển sang `dev` (hoặc tạo nhánh `feat/...`) trước khi commit/push.
   - **Mỗi khi hoàn thiện tính năng/bản sửa lỗi và kiểm thử đạt chuẩn:** AI Agent **BẮT BUỘC** tự động commit, đồng bộ (`git pull --rebase origin dev` / merge sạch) và **đẩy code lên `origin/dev`**, sau đó **luôn hỏi lại người dùng đúng câu:** *"Bạn có muốn tôi merge dev ➔ main lên Production luôn không?"*
   - **Chỉ được phép merge/push lên `main` khi người dùng xác nhận rõ ràng bằng lời** (ví dụ: *"có"*, *"deploy lên production"*, *"merge vào main"*, *"đẩy lên main"*).
2. **Tách biệt Database:**
   - Môi trường Local luôn dùng DB staging (`caythuelol_staging`). Không chạy script xóa/sửa dữ liệu trên DB Production (`caythuelol`) trừ khi người dùng yêu cầu và xác nhận rõ ràng.
3. **Chống xung đột khi làm việc nhóm (Team Workflow):**
   - Trước khi tạo nhánh mới hoặc đẩy code, luôn `git pull --rebase origin dev` để đồng bộ code mới nhất của đồng đội.
   - Gộp nhiều thay đổi nhỏ thành 1 đợt release từ `dev` ➔ `main` để đảm bảo ổn định và tiết kiệm tài nguyên build trên Vercel/Render.
