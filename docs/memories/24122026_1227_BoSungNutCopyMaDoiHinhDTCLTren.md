### 2026-12-24 12:27 (GMT+7) — Bổ sung nút Copy Mã Đội Hình ĐTCL (`TFT Team Planner Code`) trên `/tft/comps`

- **API ([route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/comps/route.ts)):** Trích xuất mã hex 3 ký tự (`code` / `codeValue`) của từng tướng từ MetaTFT lookup (`TFTSet19_latest_vi_vn.json`), tạo chuỗi chuẩn Riot Team Planner (`02` + 10 slot × 3 hex pad `000` + `tftSet`, VD: `024214033fc4133fe4493f340f000000TFTSet19`) trả về trong `comp.teamCode`.
- **UI ([TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx)):** Bổ sung nút icon `<Copy />` (chuyển sang `<Check />` khi đã sao chép + toast `sonner`) ngay trên mỗi dòng đội hình để người chơi copy dán trực tiếp vào Công cụ Lập Đội trong game.
- **Kiểm thử:** `npx tsc --noEmit`.
