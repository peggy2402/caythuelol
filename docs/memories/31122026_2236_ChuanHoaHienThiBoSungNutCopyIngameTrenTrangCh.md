### 2026-12-31 22:36 (GMT+7) — Chuẩn hóa hiển thị `INGAME_ONLY` & bổ sung nút Copy Ingame trên trang chi tiết đơn hàng

- **[OrderAccountCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderAccountCard.tsx) & [ProviderLogo.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/ProviderLogo.tsx):**
  - Ánh xạ `INGAME_ONLY` sang nhãn tiếng Việt **`Chơi cùng (Không cần mật khẩu)`** kèm icon `<Users />` (thay cho text thô `INGAME_ONLY`); đồng thời hiển thị badge **`Không cần mật khẩu`** ở ô Mật khẩu khi là đơn chơi cùng không có mật khẩu.
  - Bổ sung nút icon **Copy** bên cạnh **Tên tài khoản / Đăng nhập**.
- **[OrderGameProgressCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderGameProgressCard.tsx):** Bổ sung nút icon **Copy** ngay cạnh **Tài khoản Ingame** / **Tên nhân vật** (cho cả game Riot và game ngoài Riot).
- **Kiểm thử:** `npx tsc --noEmit` PASS.
