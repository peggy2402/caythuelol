# Rule: Multi-Game All-to-All Architecture (LeoRank)

Mọi thay đổi về Backend, Database Schema và Frontend UI/UX trong dự án LeoRank bắt buộc tuân thủ mô hình **All-to-All Multi-Game**:

1. **1 Game ➔ N Dịch vụ:** Mỗi tựa game có bảng dịch vụ, hệ thống Rank, đơn vị điểm (`LP` / `RR` / `Sao`), vai trò (Lane / Agent Role / Playstyle) và danh mục Tướng / Đặc vụ riêng biệt.
2. **1 Booster ➔ N Game ➔ N Dịch vụ:** Một Booster có thể cày nhiều tựa game cùng lúc, mỗi tựa game có dịch vụ, giá, hạng và sở trường khác nhau.
3. **1 Customer ➔ N Đơn hàng thuộc N Game & N Dịch vụ:** Toàn bộ màn hình đơn hàng (`/orders`, `/booster/my-orders`, `/orders/[id]`, `/admin/orders`, `/admin/disputes`) phải phân tách rõ từng tựa game, hỗ trợ lọc theo game và hiển thị đúng thuật ngữ theo `gameCode` của từng đơn.
4. **Cấm hardcode 1 tựa game (VD: LMHT) cho toàn hệ thống:**
   - Không hiển thị `Top / Rừng / Mid / AD / SP` cho Valorant hoặc TFT.
   - Không hiển thị `LP` / `Tướng` / `OP.GG` cho Valorant (dùng `RR` / `Đặc vụ` / `Tracker.gg`).
   - Luôn tách widget/component theo ngữ cảnh `gameCode` để dễ dàng mở rộng thêm tựa game mới.
