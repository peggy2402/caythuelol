# Feature Specification: YouTube Marketing Auto-Publishing

**Feature Branch**: `001-youtube-marketing-publishing`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Tích hợp kênh YouTube vào hệ thống Marketing để kết nối tài khoản YouTube 1-Click và tự động đăng tải video/Shorts theo lịch hoặc đăng ngay"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Kết nối & Quản lý Kênh YouTube bằng 1-Click (Priority: P1)

Quản trị viên Marketing muốn kết nối một hoặc nhiều kênh YouTube vào danh sách tài khoản mạng xã hội trong khu vực quản trị bằng thao tác ủy quyền 1 chạm, xem được tên kênh, ảnh đại diện và trạng thái token để sẵn sàng đăng video.

**Why this priority**: Không có tài khoản YouTube đã xác thực và tự động gia hạn phiên đăng nhập thì không thể thực hiện bất kỳ thao tác đăng video hay lên lịch nào.

**Independent Test**: Mở tab cấu hình tài khoản trong Marketing, nhấn kết nối YouTube, hoàn tất màn hình cấp quyền của nhà cung cấp và kiểm tra kênh YouTube xuất hiện trong danh sách với trạng thái hoạt động.

**Acceptance Scenarios**:

1. **Given** quản trị viên đã cấu hình thông tin ứng dụng kết nối YouTube hợp lệ, **When** nhấn nút kết nối YouTube và đồng ý cấp quyền, **Then** hệ thống lưu thông tin kênh (tên kênh, mã kênh, ảnh đại diện) cùng thông tin xác thực dài hạn ở trạng thái mã hóa và hiển thị kênh trong danh sách tài khoản đã kết nối.
2. **Given** phiên truy cập ngắn hạn của kênh YouTube hết hạn trước giờ đăng bài, **When** hệ thống thực hiện kiểm tra hoặc đăng bài, **Then** hệ thống tự động gia hạn phiên truy cập bằng thông tin làm mới đã lưu mà không yêu cầu quản trị viên đăng nhập lại.
3. **Given** quản trị viên muốn ngắt kết nối hoặc xóa kênh YouTube, **When** nhấn xóa và xác nhận qua hộp thoại tùy chỉnh của hệ thống, **Then** kênh bị xóa khỏi danh sách và không thể được chọn cho các bài đăng mới.

---

### User Story 2 - Đăng Video / YouTube Shorts ngay hoặc theo lịch (Priority: P1)

Quản trị viên Marketing muốn soạn nội dung video (chọn một hoặc nhiều kênh đích gồm cả YouTube, TikTok, Reels), nhập tiêu đề, mô tả, từ khóa thẻ, chế độ hiển thị (Công khai, Không công khai, Riêng tư) và chọn đăng ngay hoặc hẹn giờ để hệ thống tự động đăng video lên YouTube.

**Why this priority**: Đây là giá trị cốt lõi giúp đội vận hành đăng tải đồng loạt video ngắn/dài lên YouTube cùng các nền tảng khác từ một nơi duy nhất.

**Independent Test**: Tạo một bài đăng mới chọn tài khoản YouTube đã kết nối, đính kèm video hợp lệ, chọn chế độ hiển thị và bấm đăng ngay (hoặc hẹn giờ 1 phút sau), sau đó kiểm tra video xuất hiện trên kênh YouTube kèm liên kết kết quả trong lịch sử bài đăng.

**Acceptance Scenarios**:

1. **Given** quản trị viên chọn kênh YouTube và đính kèm video hợp lệ, **When** nhập tiêu đề (hoặc để hệ thống lấy phần mở đầu nội dung làm tiêu đề), chọn chế độ hiển thị và bấm đăng ngay, **Then** hệ thống tải video lên YouTube, lưu lại mã video cùng liên kết xem trực tiếp và đánh dấu bài đăng hoàn tất.
2. **Given** bài đăng được hẹn lịch cho cả YouTube và nền tảng khác (như TikTok hoặc Threads), **When** đến giờ phát hành, **Then** hệ thống đăng video lên YouTube độc lập với các nền tảng khác; nếu một nền tảng lỗi thì trạng thái lỗi được ghi nhận riêng cho nền tảng đó mà không làm mất kết quả của các nền tảng thành công.
3. **Given** bài đăng chỉ chứa văn bản hoặc ảnh tĩnh (không có video) nhưng có chọn kênh YouTube, **When** quản trị viên bấm lưu lịch hoặc đăng ngay, **Then** hệ thống từ chối rõ ràng và thông báo YouTube chỉ hỗ trợ nội dung video.

---

### User Story 3 - Cấu hình Ảnh Bìa & Theo dõi Trạng thái / Hạn mức (Priority: P2)

Quản trị viên muốn có thể chọn ảnh bìa tùy chỉnh cho video YouTube (nếu có) và xem rõ thông báo lỗi thân thiện khi vượt hạn mức ngày hoặc kênh chưa đủ điều kiện gắn ảnh bìa.

**Why this priority**: Giúp tăng tính chuyên nghiệp của video xuất bản và giúp người vận hành chẩn đoán ngay nguyên nhân nếu một lượt đăng bị nhà cung cấp từ chối.

**Independent Test**: Tạo bài đăng YouTube có đính kèm ảnh bìa hoặc mô phỏng lỗi hạn mức, kiểm tra hệ thống gắn ảnh bìa thành công hoặc hiển thị thông báo lỗi dễ hiểu kèm trạng thái thất bại rõ ràng.

**Acceptance Scenarios**:

1. **Given** bài đăng YouTube có đính kèm ảnh bìa hợp lệ và kênh đã xác minh tính năng ảnh bìa tùy chỉnh, **When** video được tải lên thành công, **Then** hệ thống tự động cập nhật ảnh bìa cho video đó.
2. **Given** video tải lên thành công nhưng kênh chưa đủ điều kiện đặt ảnh bìa tùy chỉnh hoặc gặp giới hạn tạm thời từ YouTube, **When** bước gắn ảnh bìa thất bại, **Then** video vẫn được giữ ở trạng thái đã đăng thành công và hệ thống ghi chú cảnh báo nhẹ cho bước ảnh bìa thay vì báo hỏng toàn bộ bài đăng.

---

### Edge Cases

- Khi video nguồn quá lớn hoặc đường dẫn video không truy cập được vào thời điểm chạy lịch, hệ thống phải đánh dấu bài đăng thất bại với lý do cụ thể và không treo tiến trình hàng đợi.
- Khi tài khoản Google cấp quyền nhưng người dùng không có kênh YouTube nào (chưa tạo kênh), hệ thống phải thông báo rõ để người dùng tạo kênh trước khi kết nối.
- Khi quyền truy cập bị thu hồi từ phía Google (token bị hủy), hệ thống phải đánh dấu tài khoản cần kết nối lại và hiển thị thông báo rõ ràng thay vì lặp lại vô hạn.
- Khi tiêu đề video vượt giới hạn 100 ký tự của YouTube hoặc mô tả vượt 5.000 ký tự, hệ thống phải cảnh báo trước khi gửi hoặc tự động chuẩn hóa an toàn để tránh lỗi từ chối từ nhà cung cấp.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống MUST hỗ trợ nền tảng `YOUTUBE` trong danh sách tài khoản mạng xã hội được quản lý, lọc và chọn khi tạo bài đăng hoặc lên lịch.
- **FR-002**: Hệ thống MUST cung cấp luồng cấu hình ứng dụng kết nối YouTube và luồng ủy quyền 1-Click cho phép quản trị viên liên kết một hoặc nhiều kênh YouTube.
- **FR-003**: Hệ thống MUST lưu trữ thông tin xác thực truy cập và làm mới ở trạng thái mã hóa, đồng thời tự động làm mới phiên truy cập khi gần hết hạn hoặc hết hạn trước khi thực hiện tác vụ đăng tải.
- **FR-004**: Hệ thống MUST kiểm tra điều kiện đầu vào trước khi lưu/đăng bài chọn kênh YouTube: bắt buộc có tệp hoặc liên kết video hợp lệ; từ chối bài viết chỉ có chữ hoặc chỉ có ảnh.
- **FR-005**: Hệ thống MUST hỗ trợ các thuộc tính đặc thù cho bài đăng YouTube gồm: Tiêu đề (tối đa 100 ký tự), Mô tả (tối đa 5.000 ký tự), Chế độ hiển thị (`Công khai`, `Không công khai`, `Riêng tư`), và danh sách thẻ từ khóa (tags) tùy chọn.
- **FR-006**: Hệ thống MUST hỗ trợ đăng ngay và đăng theo lịch tự động cho kênh YouTube, trả về mã định danh video và đường dẫn công khai sau khi xuất bản thành công.
- **FR-007**: Hệ thống MUST hỗ trợ gắn ảnh bìa tùy chỉnh sau khi tải video lên (nếu người dùng cung cấp ảnh bìa) và xử lý lỗi ảnh bìa theo hướng không làm mất trạng thái thành công của video đã tải lên.
- **FR-008**: Hệ thống MUST hiển thị lỗi chi tiết bằng tiếng Việt dễ hiểu khi quá trình kết nối hoặc đăng tải thất bại (chưa có kênh YouTube, hết hạn mức ngày, token bị thu hồi, tệp video không hợp lệ).
- **FR-009**: Giao diện quản trị Marketing MUST tuân thủ chuẩn thiết kế đa thiết bị (`360px` đến `1440px+`), dùng icon vector `lucide-react` (không dùng emoji) và dùng thông báo/hộp thoại tùy chỉnh của hệ thống (không dùng hộp thoại mặc định trình duyệt).

### Key Entities *(include if feature involves data)*

- **Tài khoản Mạng xã hội (Social Account - nền tảng YouTube)**: Lưu định danh kênh YouTube, tên hiển thị, ảnh đại diện kênh, trạng thái hoạt động, thời điểm hết hạn phiên và thông tin xác thực mã hóa.
- **Cấu hình Ứng dụng YouTube (YouTube OAuth Config)**: Lưu thông tin định danh ứng dụng kết nối và đường dẫn chuyển hướng dùng chung cho luồng liên kết 1 chạm.
- **Bài đăng Marketing (Scheduled/Published Post)**: Bổ sung tùy chọn cấu hình riêng cho YouTube (tiêu đề video, chế độ hiển thị, thẻ từ khóa, ảnh bìa tùy chọn) gắn với kết quả xuất bản (`externalPostId`, `externalUrl`, trạng thái từng kênh).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Quản trị viên hoàn tất kết nối kênh YouTube mới trong dưới 60 giây với tối đa 1 lần xác nhận cấp quyền, không cần nhập tay token.
- **SC-002**: 100% bài đăng thiếu video khi có chọn kênh YouTube bị chặn ngay ở bước kiểm tra đầu vào trước khi đưa vào hàng đợi xử lý.
- **SC-003**: Video hợp lệ được xuất bản lên YouTube (đăng ngay hoặc đúng khung giờ hẹn lịch) thành công và trả về đường dẫn xem trực tiếp trong lịch sử bài đăng.
- **SC-004**: Khi phiên đăng nhập ngắn hạn hết hạn, 100% lượt đăng tiếp theo tự động gia hạn thành công bằng thông tin làm mới (trừ trường hợp người dùng tự thu hồi quyền).

## Assumptions

- Việc bật YouTube Data API v3, cấu hình màn hình cấp quyền OAuth và thêm tài khoản quản trị vào danh sách Test Users (nếu ứng dụng ở chế độ Testing) do quản trị viên thực hiện trên Google Cloud Console.
- Quyền hạn hệ thống giới hạn trong khu vực quản trị Marketing (chỉ quản trị viên có quyền marketing mới được kết nối kênh và đăng bài).
- Giao diện Marketing hiện tại hỗ trợ sẵn cơ chế tải video/ảnh lên dịch vụ lưu trữ trung gian trước khi phát hành, nên luồng YouTube có thể tái sử dụng nguồn video đã tải lên hoặc tệp trực tiếp.
- Hạn mức đăng tải hằng ngày tuân theo giới hạn mặc định của YouTube (tối đa 100 lượt tải lên/ngày cho mỗi dự án chưa xin mở rộng).
