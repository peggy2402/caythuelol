### 2026-12-13 14:25 (GMT+7) — Sửa lỗi Google Search Console Review Snippets (`<parent_node>`)

- Gỡ `aggregateRating` khỏi khối JSON-LD `"@type": "Service"` trong `src/app/layout.tsx` (vì Google Rich Results không hỗ trợ `aggregateRating` trên loại `Service`, gây lỗi nghiêm trọng trên toàn bộ các URL của `leorankgg.vn`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
