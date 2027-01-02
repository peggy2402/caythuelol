### 2026-12-16 08:22 (GMT+7) — Thiết lập nhánh `dev` và quy tắc bảo vệ Production trong `AGENTS.md`

- **`AGENTS.md`:** Bổ sung mục **Quy tắc Git Branching & Bảo vệ Production** — mặc định làm việc trên nhánh `dev` / `feat/*`, cấm AI tự ý `git push origin main` khi chưa có yêu cầu deploy Production rõ ràng, đồng bộ `git pull --rebase origin dev` cho team 2 người.
- **Git:** Tạo nhánh `dev` từ `main` và đẩy lên `origin/dev`.
