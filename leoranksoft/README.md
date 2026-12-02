# LeoRank Desktop (`leoranksoft`)

Ứng dụng Desktop đa tựa game chính thức của nền tảng **LeoRank** ([leorank.site](https://www.leorank.site/)), xây dựng bằng **Rust + Tauri 2 + React/TypeScript**.

## Trạng thái các Phase
- [x] **Phase 0 — Repository Audit & Architecture:** Hoàn thành ([`docs/PHASE0_ARCHITECTURE_AUDIT.md`](./docs/PHASE0_ARCHITECTURE_AUDIT.md)).
- [x] **Phase 1 — Rust Workspace & Tauri 2 Foundation:** Hoàn thành (`unsafe_code = "forbid"`, `cargo fmt`, `clippy -D warnings`, 18/18 Rust tests pass).
- [x] **Phase 2 — React Desktop Shell:** Hoàn thành (6 màn hình Dark Mode LeoRank, VI/EN, 4/4 Vitest tests pass).
- [x] **Phase 3 — NestJS Desktop API & Device Management:** Hoàn thành (`/api/desktop/devices/*`, `/api/desktop/orders`, `/api/desktop/app/version`).
- [x] **Phase 4 — Native Game Detection & Process Manager:** Hoàn thành (macOS `.app`/`Info.plist` + Windows paths + manual override + `sysinfo` process inspection).
- [x] **Phase 5 — LoL Adapter & Authorized Spectator POC:** Hoàn thành (NestJS `SpectatorModule` với Riot Spectator-V5, AES-256 encrypted `encryptionKey` at rest, atomic single-use TTL 90s session, zero-shell launcher + Vanguard fallback).
- [x] **Phase 7 & 8 Foundation (CI/CD & `/download`):** Đã hoàn tất GitHub Actions (`.github/workflows/desktop-ci.yml`, `desktop-release.yml`) và trang tải `https://www.leorank.site/download`.
- [ ] **Phase 6 (Còn lại trước Production):** Tạo cặp khóa Ed25519 cho Tauri Signed Updater (`pubkey` trong `tauri.conf.json` + `TAURI_SIGNING_PRIVATE_KEY` trong GitHub Secrets), chứng chỉ ký số macOS/Windows & kiểm thử thực tế trên máy thật.

## Quy trình nâng version & phát hành bản mới (macOS + Windows tự động)
1. Nâng số phiên bản đồng bộ ở 3 file theo chuẩn Semantic Versioning (`0.1.0` ➔ `0.1.1` / `0.2.0` / `1.0.0`):
   - `leoranksoft/Cargo.toml` (`[workspace.package].version`)
   - `leoranksoft/apps/desktop/src-tauri/tauri.conf.json` (`version`)
   - `leoranksoft/frontend/package.json` (`version`)
2. Commit & tạo Git tag bắt đầu bằng `desktop-v`:
   ```bash
   git tag desktop-v0.1.0
   git push origin main --tags
   ```
3. **GitHub Actions** tự động build song song **macOS Apple Silicon (`.dmg`)**, **macOS Intel (`.dmg`)**, **Windows x64 (`.exe` / `.msi`)** và phát hành lên `https://github.com/peggy2402/caythuelol/releases`.
4. Trang `https://www.leorank.site/download` tự động đồng bộ link tải mới nhất qua `GET /api/desktop/app/version`.
