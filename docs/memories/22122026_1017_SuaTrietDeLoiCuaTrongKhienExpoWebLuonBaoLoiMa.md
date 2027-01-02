### 2026-12-22 10:17 (GMT+7) — Sửa triệt để lỗi `Illegal invocation` của `window.fetch` trong `ApiClient` khiến Expo Web luôn báo lỗi mạng

- **Nguyên nhân gốc:** Trong `leorankmobile/src/core/api/client.ts`, `this.fetchImpl = config.fetchImpl ?? fetch` sau đó gọi `this.fetchImpl(url, init)` khiến `this` bên trong `window.fetch` bị gắn sang instance `ApiClient` thay vì `window`. Trên trình duyệt Chrome/Safari/Firefox, `window.fetch` lập tức ném `TypeError: Failed to execute 'fetch' on 'Window': Illegal invocation` trước cả khi gửi request mạng, và `normalizeTransportError` biến lỗi này thành thông báo *"Không thể kết nối tới máy chủ LeoRank. Kiểm tra lại kết nối mạng."*
- **Thay đổi (`leorankmobile/`):**
  - `src/core/api/client.ts`: Bọc `defaultFetchImpl = (input, init) => globalThis.fetch(input, init)` và gọi qua biến cục bộ `const fetchFn = this.fetchImpl; await fetchFn(...)` để không bao giờ truyền sai `this`; đồng thời log chi tiết lỗi transport thật trong môi trường Dev (`!(err instanceof AppError)`).
  - `tests/unit/api-client.test.ts`: Bổ sung unit test hồi quy mô phỏng `window.fetch` nghiêm ngặt kiểm tra `this === undefined || this === globalThis`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **34/34** unit & integration tests PASS.
