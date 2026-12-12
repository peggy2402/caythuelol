# Phase 0 — Repository Audit & Architecture Assessment
## LeoRank Desktop (`caythuelol/leoranksoft`) — Rust + Tauri 2

> **Ngày kiểm toán:** 2026-12-03  
> **Phạm vi:** Audit hệ thống LeoRank hiện tại (`Next.js` + `NestJS` + `MongoDB`), đánh giá kiến trúc Desktop, chuẩn hóa hợp đồng API, phân tích kỹ thuật Riot Spectator-V5 / Vanguard và lập lộ trình triển khai 8 Phase.

---

## 1. Architecture Assessment (Đánh giá kiến trúc)

### Hiện trạng LeoRank Monorepo (`caythuelol`)
- **Web Frontend:** Next.js App Router (`src/`), TypeScript strict, Tailwind CSS, Zustand/React Hooks. Root `tsconfig.json` đã được cập nhật loại trừ `leoranksoft/` để tránh xung đột build Vercel/Next.js.
- **Backend API:** NestJS (`backend/`, prefix toàn cục `/api`), MongoDB/Mongoose (`24` schemas, `19` modules).
- **Xác thực hiện tại:** `POST /api/auth/login` trả về JWT đơn (`token`) dùng cả cookie lẫn `Authorization: Bearer`. Chưa có refresh token rotation, chưa có danh sách thiết bị (`DesktopDevice`) và chưa có cơ chế thu hồi token phía server (`POST /api/auth/logout` mới xóa cookie).
- **Riot Integration hiện tại (`backend/src/modules/public/public.service.ts`):** Đã tích hợp Riot `account/v1`, `league/v4`, `summoner/v4`, `match/v5` với `RIOT_API_KEY` mã hóa trong MongoDB `SystemSetting`. **Chưa** tích hợp `spectator/v5` và **chưa** có module quản lý phiên xem trận (`SpectatorSession`).
- **Môi trường phát triển cục bộ:** macOS ARM64 (Apple Silicon), Node `v26.0.0`. Cần cài đặt / xác minh `rustup` (Rust stable), `cargo`, `pnpm`, và Xcode Command Line Tools trước khi chạy Phase 1.

### Kiến trúc mục tiêu cho LeoRank Desktop
- **Desktop Shell & Security Boundary:** Tauri 2 (Rust core quản lý toàn bộ tác vụ nhạy cảm: HTTP client, Keychain/Credential Manager, phát hiện game, quản lý tiến trình, xác thực deep link; React UI chỉ là presentation layer không giữ bí mật hay quyền OS trực tiếp).
- **Backend-for-Desktop (BFF) trong NestJS:** Mọi khóa Riot API, kiểm tra quyền sở hữu đơn hàng và tạo phiên `SpectatorSession` dùng 1 lần (single-use, TTL 60–90s) nằm 100% ở NestJS server.

---

## 2. Recommended Rust Workspace (Cấu trúc Cargo Workspace đề xuất)

Gom gọn các crate theo đúng trách nhiệm thực tế (tránh tạo crate rỗng):

```text
leoranksoft/
├── Cargo.toml                         # Cargo workspace root (resolver = "2")
├── pnpm-workspace.yaml                # Quản lý frontend/
├── .gitignore
├── README.md
├── docs/
│   └── PHASE0_ARCHITECTURE_AUDIT.md
├── apps/
│   └── desktop/
│       └── src-tauri/                 # Tauri 2 app binary + thin IPC layer
│           ├── Cargo.toml
│           ├── tauri.conf.json
│           ├── capabilities/          # Minimal capabilities (default.json)
│           ├── icons/
│           └── src/
│               ├── main.rs
│               ├── lib.rs
│               ├── commands/          # Typed Tauri IPC commands + input validation
│               ├── state/             # AppState (Arc<RwLock<...>>)
│               ├── events/            # Typed frontend events + deep-link dispatch
│               └── security/          # URL allowlist, redaction, deep-link parser
├── crates/
│   ├── core/                          # Domain models, typed errors, config, tracing & redacted diagnostics
│   ├── api-client/                    # Reqwest HTTPS client, timeout, bounded retry, request-id, DTOs
│   ├── auth/                          # OS Keychain/Credential Manager (keyring), session lifecycle, device identity
│   ├── game-adapters/                 # GameAdapter trait, GameRegistry, GameManager, shared OS game/process detection
│   │   ├── Cargo.toml                 # (Re-exports shared + lol + valorant adapters)
│   │   └── src/
│   │       ├── lib.rs
│   │       ├── traits.rs              # GameAdapter, SpectatorProvider traits
│   │       ├── registry.rs            # GameRegistry & GameManager
│   │       ├── detection/             # Native macOS (.app/Info.plist) & Windows (paths/process) detection
│   │       ├── process/               # Safe process inspection & validated spawning (no shell!)
│   │       ├── lol/                   # League of Legends adapter + Spectator launcher/fallback
│   │       └── valorant/              # Valorant detection-only adapter (honest Unsupported for spectator)
│   └── spectator/                     # Spectator session state machine, strict parameter validator, audit events
├── frontend/                          # React + TypeScript + Vite + Tailwind + shadcn/ui + Zustand
│   └── src/
│       ├── components/
│       ├── pages/                     # Dashboard, My Orders, Live Spectator, Game Library, Settings, Account
│       ├── layouts/
│       ├── hooks/
│       ├── stores/
│       └── services/                  # Typed wrappers around Tauri invoke()
└── .github/
    └── workflows/                     # ci.yml + release.yml (macOS arm64/x64 + Windows x64)
```

> **Lý do tinh gọn:** Gộp `device-manager` vào `auth`, và gộp `game-detection` + `process-manager` + `game-manager` + `lol/valorant` thành module rõ ràng bên trong `crates/game-adapters` (hoặc tách `detection`/`process` thành crate riêng nếu phình to) giúp giảm boilerplate, thời gian compile nhanh và ranh giới phụ thuộc sạch sẽ.

---

## 3. Tauri 2 Plugin Requirements

Chỉ cài đúng các plugin chính thức tối thiểu:
1. `tauri-plugin-deep-link` — Đăng ký và xử lý custom URL scheme `leorank://` (cả cold-start và running app).
2. `tauri-plugin-single-instance` — Đảm bảo chỉ chạy 1 instance trên Windows/macOS; chuyển deep link từ instance mới sang instance đang chạy.
3. `tauri-plugin-updater` — Cơ chế cập nhật chính thức có xác minh chữ ký Ed25519 (không bao giờ tắt ở production).
4. `tauri-plugin-process` — Chỉ dùng `relaunch()` sau khi cài xong bản cập nhật.
5. `tauri-plugin-dialog` — Cho phép người dùng chọn thủ công thư mục cài game khi auto-detect không thấy.
6. `tauri-plugin-opener` — Mở liên kết ngoài (website LeoRank, trang tải, hướng dẫn) qua **strict URL allowlist** (`https://www.leorankgg.vn/*`, `https://leorankgg.vn/*`, và tương thích ngược `https://www.leorank.site/*`, `https://leorank.site/*`).

> **Tuyệt đối KHÔNG dùng:** `tauri-plugin-shell` (tránh mở bề mặt thực thi lệnh shell từ frontend), `tauri-plugin-fs` quyền rộng.

---

## 4. Dependencies (Rust & Frontend)

### Rust Workspace
- **Async & Runtime:** `tokio` (`rt-multi-thread`, `macros`, `time`, `process`, `sync`), `async-trait`
- **Serialization & Validation:** `serde`, `serde_json`, `url`, `uuid` (`v4`, `serde`), `regex`, `chrono` (`serde`)
- **HTTP:** `reqwest` (`rustls-tls`, `json`, `gzip` — dùng rustls để tránh phụ thuộc OpenSSL khi build chéo)
- **Error & Observability:** `thiserror`, `anyhow`, `tracing`, `tracing-subscriber` (`env-filter`, `json`)
- **OS Security & System:** `keyring` (macOS Keychain / Windows Credential Manager), `sysinfo` (kiểm tra tiến trình game đang chạy & thông tin OS/arch), `plist` (đọc `Info.plist` của `.app` trên macOS), `dirs`
- **Tauri 2:** `tauri = "2"`, `tauri-build = "2"` + 6 plugin chính thức ở mục 3.

### Frontend (`pnpm`)
- `react`, `react-dom`, `typescript`, `vite`, `@vitejs/plugin-react`
- `@tauri-apps/api`, `@tauri-apps/plugin-opener`, `@tauri-apps/plugin-dialog`, `@tauri-apps/plugin-updater`
- `tailwindcss`, `class-variance-authority`, `clsx`, `tailwind-merge` (shadcn/ui primitives + Radix UI)
- `lucide-react` (tuân thủ nghiêm ngặt quy tắc không dùng emoji làm icon UI)
- `zustand`, `react-router-dom` (hoặc `@tanstack/react-router`)
- Testing: `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`

---

## 5. Security Model

| Lớp bảo vệ | Cơ chế áp dụng |
|---|---|
| **Tauri Capabilities** | Tối thiểu quyền trong `capabilities/default.json`; mọi IPC command đều có DTO đầu vào/đầu ra định kiểu chặt và validate phía Rust. |
| **CSP** | Strict Content Security Policy trong `tauri.conf.json`: chỉ cho phép `self`, chặn `unsafe-eval`, chặn inline scripts, chỉ mở `connect-src` cần thiết (vì mọi API call thực tế đi qua Rust `api-client`, frontend thậm chí không cần gọi trực tiếp domain ngoài!). |
| **Lưu trữ bí mật** | Access token & device secret lưu trong **macOS Keychain** / **Windows Credential Manager** qua `keyring`. Frontend **không bao giờ** nhận raw token, Riot API key hay OS process handle. |
| **Deep Link (`leorank://`)** | Chỉ chấp nhận `leorank://spectate?session=<UUID/opaque-token>`. Validate format chặt tại Rust; gửi `session` lên server để đổi (single-use, TTL ngắn 60–90s, gắn với `userId` + `deviceId`). Tuyệt đối không đặt Riot key hay JWT trong URL. |
| **Thực thi tiến trình** | **KHÔNG bao giờ chạy shell (`sh -c`, `cmd /C`)** hay tự ý `chmod +x`. Rust xác thực đường dẫn binary chính xác, kiểm tra quyền thực thi (nếu thiếu chỉ báo lỗi hướng dẫn rõ ràng cho người dùng), rồi gọi trực tiếp `tokio::process::Command::new(exe)` với mảng `.arg(...)` riêng biệt. |
| **Redacted Logging** | Tầng `tracing` tự động che `Authorization`, `password`, `token`, `encryptionKey`, `sessionToken` trước khi ghi log hoặc xuất file chẩn đoán (diagnostic export). |

---

## 6. NestJS API Requirements (Mở rộng trên Backend LeoRank hiện có)

### Endpoints hiện có dùng lại được
- `POST /api/auth/login` — Đăng nhập (trả `{ success, token, user }`).
- `GET /api/user/profile` — Thông tin tài khoản hiện tại.
- `GET /api/orders` & `GET /api/orders/:id` — Danh sách và chi tiết đơn của Customer.
- `GET /api/boosters/my-orders` — Danh sách đơn của Booster (khi được cấp quyền).

### Endpoints mới cần thiết kế & bổ sung (Module `desktop` + `spectator` trong NestJS)
1. **Quản lý thiết bị (`DesktopDevice` MongoDB schema):**
   - `POST /api/desktop/devices/register` — Đăng ký thiết bị (`deviceUuid`, `name`, `os`, `arch`, `appVersion`), gắn `userId`, cấp `deviceToken` hoặc ràng buộc phiên có thể thu hồi.
   - `GET /api/desktop/devices` — Liệt kê thiết bị đã liên kết của user.
   - `DELETE /api/desktop/devices/:deviceId` — Thu hồi quyền thiết bị ngay lập tức (server kiểm tra `revokedAt` trong guard).
2. **Đơn hàng cho Desktop:**
   - `GET /api/desktop/orders` — Trả danh sách đơn hợp lệ của user kèm cờ `spectatorEligible`, `gameCode`, `status`, `ingameName` (không lộ dữ liệu nhạy cảm như mật khẩu tài khoản game!).
3. **Phiên Spectator dùng 1 lần (`SpectatorSession` MongoDB schema có TTL index):**
   - `POST /api/spectator/sessions` — Nhận `{ orderId }`, xác thực user là chủ đơn (hoặc booster được phép) & đơn đang `IN_PROGRESS`, gọi Riot Spectator-V5 phía server, sinh `sessionId` ngẫu nhiên (TTL 60–90 giây, `consumedAt: null`), trả về `leorank://spectate?session=<sessionId>`.
   - `POST /api/spectator/sessions/consume` — Desktop gửi `{ sessionId, deviceId }`. Dùng `findOneAndUpdate({ sessionId, consumedAt: null, expiresAt: { $gt: now } }, { $set: { consumedAt: now } })` (atomic chống replay 100%). Trả metadata spectator đã kiểm chứng.
   - `POST /api/spectator/sessions/:sessionId/status` — Desktop báo cáo trạng thái launch (`LAUNCHED`, `FAILED_VANGUARD`, `GAME_NOT_FOUND`, `FALLBACK_USED`) để chẩn đoán.
4. **Cập nhật ứng dụng:**
   - `GET /api/desktop/app/version` — Trả manifest tương thích Tauri Updater (`version`, `notes`, `pub_date`, `platforms` với chữ ký `.sig`).

---

## 7. Riot Spectator Limitations & Phân tích đoạn lệnh OP.GG bạn tìm thấy

### Bản chất kỹ thuật của đoạn lệnh trên OP.GG
Đoạn lệnh bạn thấy trên OP.GG:
```bash
riot_launched=true ./LeagueofLegends.app/Contents/MacOS/LeagueofLegends \
  "spectator spectator.vn2.lol.pvp.net:8080 <ENCRYPTION_KEY> <GAME_ID> VN2" \
  "-UseRads" "-GameBaseDir=.."
```
Thực chất gồm 4 thành phần:
1. `spectator.vn2.lol.pvp.net:8080`: Địa chỉ Spectator server chuẩn của Riot theo từng `platformId` (`VN2`, `NA1`, `KR`, `EUW1`, ...).
2. `<ENCRYPTION_KEY>`: Chính là trường `observers.encryptionKey` được trả về từ **Riot Spectator-V5 API chính thức** (`GET /lol/spectator/v5/active-games/by-summoner/{encryptedPUUID}`). Đây **không phải bí mật riêng của OP.GG** — bất kỳ ứng dụng nào có Riot API key hợp lệ đều nhận được dữ liệu này từ Riot.
3. `<GAME_ID>` và `<PLATFORM_ID>`: Trường `gameId` và `platformId` từ cùng response Spectator-V5.
4. `riot_launched=true` & binary `LeagueofLegends` / `League of Legends.exe`: Cờ truyền thống để gọi trực tiếp binary game ở chế độ Spectator.

### 3 Giới hạn & Rào cản thực tế bắt buộc phải rõ ràng (2025–2026)

1. **Riot Vanguard chặn khởi chạy trực tiếp trên Windows (Rào cản kỹ thuật lớn nhất):**
   - Sau khi Riot triển khai **Vanguard** (kernel-level anti-cheat) cho LMHT trên Windows, việc gọi trực tiếp `League of Legends.exe` bằng CLI / file `.bat` bên ngoài luồng xác thực của **Riot Client** thường bị Vanguard chặn, văng lỗi *"Vanguard must be running"* hoặc đóng âm thầm (`Access Denied` / crash).
   - Trên **macOS** (dùng user-space Vanguard/Embedded), cách gọi binary trực tiếp đôi lúc vẫn chạy được ở một số bản vá nhưng rất không ổn định và dễ hỏng sau mỗi bản cập nhật Riot Client / Metal.
   - **Hệ quả thiết kế:** Không được hứa hẹn 100% "bấm là mở trực tiếp game" trên mọi máy Windows nếu chưa kiểm thử thực tế với phiên bản Vanguard hiện hành. Kiến trúc `SpectatorProvider` phải tách rõ 3 tầng:
     - **Live Match Status (100% khả thi khi có Riot API hợp lệ):** Hiển thị trạng thái trận đang đánh trực tiếp ngay trong LeoRank Desktop (Tướng đang chơi, đội hình 10 người, thời gian trận, chế độ) từ Spectator-V5.
     - **Native Spectator Launcher (Experimental / Feature-flagged):** Chỉ kích hoạt sau khi kiểm chứng trực tiếp trên máy thật (macOS/Windows), dùng `tokio::process::Command` không qua shell, không tự `chmod +x`, có phát hiện lỗi Vanguard rõ ràng.
     - **Safe Manual Fallback:** Hướng dẫn người dùng cách xem trực tiếp qua League Client chính thức hoặc hiển thị Live Match Dashboard khi Vanguard chặn direct-launch.

2. **Chính sách Riot Developer Relations & Production API Key (Rào cản pháp lý / vận hành):**
   - Điều khoản Riot Games Developer Policy **cấm cấp Production API Key** cho sản phẩm hỗ trợ tài khoản chia sẻ / cày thuê (MMR Boosting).
   - Development API Key chỉ có hiệu lực **24 giờ** và bị giới hạn rate limit nghiêm ngặt (20 req/s, 100 req/2m).
   - Trước khi phát hành công khai tính năng Live Spectator dựa trên Riot API, đội ngũ LeoRank cần rà soát mức độ tuân thủ với Riot Developer Relations hoặc chỉ bật tính năng Spectator khi có quyền truy cập API được phê duyệt hợp lệ.

3. **Tuyệt đối không dùng cơ chế của OP.GG:**
   - LeoRank Desktop sẽ **không bao giờ** scrape OP.GG, trích xuất token của OP.GG, chạy script tải về từ bên thứ 3 hay tự ý `chmod +x` file hệ thống của người dùng.

---

## 8. Build and Release Plan

- **CI (`ci.yml`):** Chạy trên mọi PR/push vào `leoranksoft/**`:
  - `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`
  - `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test`
- **Release (`release.yml` — tag `desktop-v*`):**
  - Matrix build bằng `tauri-apps/tauri-action`:
    - `macos-latest` (`aarch64-apple-darwin` — Apple Silicon) → `.dmg` + `.app.tar.gz` + `.sig`
    - `macos-latest` (`x86_64-apple-darwin` — Intel) → `.dmg` + `.app.tar.gz` + `.sig`
    - `windows-latest` (`x86_64-pc-windows-msvc`) → `.msi` / NSIS `.exe` + `.sig`
  - Tạo `latest.json` (Tauri Updater manifest) kèm chữ ký Ed25519 (lưu private key trong GitHub Secrets `TAURI_SIGNING_PRIVATE_KEY`, không bao giờ commit).
  - **Code Signing & Notarization:**
    - macOS: Cần Apple Developer ID Application Certificate + App Store Connect API Key / Apple ID notarization credentials (chưa có → đánh dấu rõ là bản Unsigned Dev/Beta cho đến khi cấu hình secret).
    - Windows: Cần EV/OV Code Signing Certificate (hoặc Azure Trusted Signing) để tránh cảnh báo Windows SmartScreen.
  - **Website Download:** Tạo trang `https://www.leorankgg.vn/download` đọc release metadata mới nhất, tự nhận diện OS (macOS Apple Silicon / Intel / Windows x64) kèm SHA-256 checksum.

---

## 9. Risks (Rủi ro trọng yếu & Hướng giảm thiểu)

| Rủi ro | Mức độ | Giảm thiểu |
|---|---|---|
| **Vanguard chặn launch LMHT trực tiếp trên Windows** | Cao | Thiết kế `SpectatorProvider` có fallback sang Live Match Dashboard trong app & hướng dẫn xem qua Riot Client; test thực tế trên Windows 11 + macOS trước khi bật mặc định. |
| **Riot từ chối cấp Production API Key** | Cao | Tách rõ tính năng Spectator phía sau feature flag & interface `SpectatorProvider`; các tính năng cốt lõi của Desktop (Quản lý đơn, trạng thái game, thông báo, bảo mật thiết bị) hoạt động độc lập hoàn toàn. |
| **Thiếu chứng chỉ ký số macOS/Windows** | Trung bình | Gatekeeper (macOS) & SmartScreen (Windows) sẽ cảnh báo nếu không ký. Chuẩn bị pipeline ký số sẵn nhưng chỉ tuyên bố "production-ready" khi đã nạp đầy đủ certificate secrets. |
| **Token JWT hiện tại chưa hỗ trợ revoke theo thiết bị** | Trung bình | Bổ sung collection `DesktopDevice` & kiểm tra `revokedAt` trong `DesktopAuthGuard` ở Phase 3 để thu hồi phiên tức thì. |
| **Xung đột build giữa Next.js và `leoranksoft/frontend`** | Thấp | Đã loại trừ `leoranksoft` trong root `tsconfig.json`; giữ `pnpm-workspace.yaml` độc lập bên trong `leoranksoft/`. |

---

## 10. Implementation Roadmap (Lộ trình 8 Phase)

- **Phase 0 (Hoàn tất):** Kiểm toán repo, chốt kiến trúc, tạo thư mục `leoranksoft/` và tài liệu thiết kế.
- **Phase 1 — Rust Workspace & Tauri 2 Foundation:** Khởi tạo `Cargo.toml` workspace, crates `core`, `api-client`, `auth`, `game-adapters`, `spectator`, cấu hình Tauri 2 + minimal capabilities + tracing.
- **Phase 2 — React Desktop Shell:** Khởi tạo Vite + React + TypeScript + Tailwind + shadcn/ui + Lucide + Zustand; dựng layout Dark Mode LeoRank (Tiếng Việt + cấu trúc i18n EN) với 6 trang (Dashboard, My Orders, Live Spectator, Game Library, Settings, Account).
- **Phase 3 — Auth & Device Management:** Bổ sung `DesktopModule` trên NestJS (`/api/desktop/devices/*`, `/api/desktop/orders`) và tích hợp OS Keychain/Credential Manager + đăng nhập/thu hồi thiết bị trên Rust.
- **Phase 4 — Native Game Detection & Process Manager:** Phát hiện cài đặt & tiến trình LMHT/Valorant native trên macOS (`.app` + `Info.plist`) & Windows + chọn đường dẫn thủ công + bộ test unit/integration.
- **Phase 5 — LoL Adapter & Authorized Spectator POC:** Bổ sung `SpectatorModule` trên NestJS (single-use session + Spectator-V5 server-side), triển khai `LolAdapter` + `SpectatorProvider` + Live Match view + kiểm thử trực tiếp trên máy thật (macOS/Windows) đối chiếu hành vi Vanguard.
- **Phase 6 — Deep Links, Updater & Security Hardening:** Kích hoạt `leorank://spectate?session=...` (cold-start & running), `tauri-plugin-updater` có chữ ký, redacted diagnostics export, security audit.
- **Phase 7 — Cross-Platform Builds (CI/CD):** Thiết lập GitHub Actions build macOS ARM64/x64 + Windows x64, ký số & notarization khi có credentials.
- **Phase 8 — Production Release & `/download`:** Xuất bản bản phát hành có chữ ký + tích hợp trang `https://www.leorankgg.vn/download`.
