# Handoff: trạng thái hiện tại và việc tiếp theo

Đọc file này trước khi phát triển tiếp. Cập nhật lần cuối: 30/12/2026, commit `1687e28`.

## Trạng thái

- Repo **công khai**, deploy GitHub Pages tự động khi push lên `main`: https://thachhuynhit.github.io/interview-prep/
- Đã xong:
  - Giai đoạn 1: khung app, ngân hàng câu hỏi, flashcard SM-2, sao lưu/khôi phục.
  - Một phần giai đoạn 4: trang Tiến độ, README, deploy Pages.
  - Thêm ngoài kế hoạch: trắc nghiệm (`/quiz`), đánh dấu ⭐, các chế độ ôn tự do.
- Nội dung:
  - 334 câu tự luận (`content/*.json`) và 239 câu trắc nghiệm (`content/mcq/*.json`), chia 18 chủ đề.
  - Không câu nào đang `needsReview`.
- Kiểm tra lần cuối: `validate:content`, `typecheck` và `lint` đều sạch; 57/57 test pass; build Pages chạy được.
- Responsive đã rà ở 360/390/768/1024/1440px, cả sáng lẫn tối, không tràn ngang.

## Việc tiếp theo (chờ chủ repo duyệt trước khi làm)

**Giai đoạn 2: phỏng vấn thử và kho STAR**
- Phỏng vấn thử:
  - Chọn chủ đề, số câu, thời gian mỗi câu (60–120 giây), có đếm ngược.
  - Trả lời bằng cách gõ, hoặc qua mic: Web Speech API nếu có, nếu không thì MediaRecorder để tự nghe lại.
- Hết buổi:
  - Hiện câu trả lời cạnh `keyPoints` để tự đánh dấu ý nào đã nói được.
  - Nút **Copy prompt chấm điểm**. App chỉ tạo prompt, không gọi API AI.
- Kho STAR:
  - Form S/T/A/R gắn tag. Khi luyện câu behavioral, gợi ý câu chuyện có tag khớp.
  - Ước lượng thời gian nói theo 140 từ/phút, cảnh báo nếu quá 2 phút.
  - Kho **trống ban đầu**, vì repo không chứa dữ liệu cá nhân.
- Lưu lịch sử phỏng vấn thử vào `AppData`. Cần tăng `DATA_VERSION` lên 4 và thêm bước migrate v3 → v4 kèm test.
- Trang Tiến độ thêm lịch sử phỏng vấn thử. "Chủ đề yếu" tính cả kết quả phỏng vấn thử.
- Test: logic phiên phỏng vấn, ước lượng thời gian nói, khớp tag, migrate.

**Giai đoạn 3: luyện code**
- Khoảng 20 bài: debounce, throttle, deep clone, Promise.all, event emitter, LRU cache, flatten, useDebounce, infinite scroll, autocomplete…
- Editor CodeMirror 6.
- Chạy test trong Web Worker, có giới hạn thời gian; quá giờ thì terminate worker và báo "Timeout".
- Mỗi bài có đề, test mẫu, lời giải tham khảo và độ phức tạp.
- Bài dính React: chỉ test phần logic thuần, phần UI chỉ có lời giải tham khảo.
- Test: trình chạy có timeout, và lời giải mẫu của mọi bài phải pass test của chính nó.

## Quy tắc bắt buộc

- **Không dữ liệu cá nhân trong repo** (không tên, email, CV). Dữ liệu người dùng chỉ ở localStorage. Đừng commit file sao lưu.
- Không gọi API AI, không lưu API key.
- Làm theo từng giai đoạn. Xong mỗi giai đoạn: chạy `pnpm validate:content && pnpm typecheck && pnpm lint && pnpm test && pnpm build`, tóm tắt, tắt dev server, chờ duyệt.
- UI:
  - Ưu tiên mobile 360px. Ô nhập 16px, nút cao ≥ 40px.
  - Có dark mode, focus rõ ràng, `aria-label` cho nút chỉ có icon.
  - Rà responsive ở 5 cỡ màn hình × sáng/tối trước khi báo xong.
- Nội dung: không bịa. Câu chưa chắc đặt `needsReview: true`. `sources` chỉ dùng domain trong allow-list (`src/lib/validateContent.ts`).

## Lưu ý kỹ thuật

- **Next 16.5 khác dữ liệu huấn luyện.** Đọc `node_modules/next/dist/docs/` trước khi viết code (xem `AGENTS.md`).
- `next.config`:
  - `output: 'export'`, `trailingSlash: true`, `devIndicators: false`.
  - `basePath` lấy từ env `PAGES_BASE_PATH`; workflow tự truyền giá trị này.
- State phía client:
  - Dùng `useSyncExternalStore` (`src/lib/store.ts`), snapshot phía server là `null`.
  - Trang dùng `useSearchParams` phải bọc trong `Suspense`.
- Không export giá trị không phải component từ module `'use client'` sang code server. Ví dụ: script chống nháy theme nằm ở `src/lib/themeScript.ts`, không đặt trong `theme.ts`.
- Dữ liệu (`src/lib/data.ts`):
  - `DATA_VERSION = 3`. `AppData` gồm `cards`, `reviews` (có cờ `practice`), `starred`, `mcq`, `mcqLog`, `settings.newPerDay`.
  - Mọi thay đổi cấu trúc phải đi qua `migrate`.
- Thêm chủ đề mới: sửa `src/lib/topics.ts` và `scripts/validate-content.mts`, rồi import trong `src/lib/content.ts` và `src/lib/mcq.ts`.
- Build thử bản Pages trên Windows Git Bash:
  ```bash
  MSYS_NO_PATHCONV=1 PAGES_BASE_PATH=/interview-prep pnpm build
  ```
  Thiếu `MSYS_NO_PATHCONV` thì Git Bash đổi đường dẫn và build báo "basePath has to start with a /".
- Dev server chạy cổng 5320.
- Git: commit bằng email noreply của GitHub (đã cấu hình trong repo local).
