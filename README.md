# Interview Prep

Web app ôn phỏng vấn Frontend Engineer (React/TypeScript): ngân hàng câu hỏi và flashcard lặp lại ngắt quãng (SM-2).
Chạy tĩnh hoàn toàn, không backend, không gọi API AI. Dữ liệu học của bạn chỉ nằm trong `localStorage` của trình duyệt.

> Trạng thái: **giai đoạn 1** (khung app, ngân hàng câu hỏi, flashcard, sao lưu/khôi phục).
> Giai đoạn sau: phỏng vấn thử + kho STAR, luyện code, trang tiến độ.

## Chạy trên máy

Cần Node 22+ và pnpm.

```bash
pnpm install
pnpm dev            # http://localhost:5320
```

Bản build tĩnh (thư mục `out/`, mở bằng bất kỳ static server nào):

```bash
pnpm build
npx serve out       # hoặc: python -m http.server -d out 5321
```

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `pnpm dev` | Dev server ở cổng 5320 |
| `pnpm build` | Build tĩnh ra `out/` |
| `pnpm test` | Chạy test Vitest (SM-2, hàng đợi ôn, sao lưu/khôi phục, lọc, content) |
| `pnpm validate:content` | Kiểm tra toàn bộ `content/*.json` |
| `pnpm lint` / `pnpm typecheck` | ESLint / TypeScript |

## Thêm hoặc sửa câu hỏi

Mỗi chủ đề là một file `content/<chủ-đề>.json`, chứa một mảng câu hỏi:

```json
{
  "id": "js-closure-01",
  "topic": "javascript",
  "level": "mid",
  "question": "What is a closure and when have you used one?",
  "keyPoints": ["A function plus the variables of the scope it was created in", "…"],
  "code": "tuỳ chọn, ví dụ code ngắn",
  "tags": ["closure", "scope"],
  "sources": ["https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures"],
  "needsReview": false
}
```

Quy tắc (script `pnpm validate:content` và test sẽ báo lỗi nếu sai):

- `id` dạng kebab-case, không trùng giữa các file. `topic` phải trùng tên file.
- `level`: `junior` | `mid` | `senior`. `keyPoints` ít nhất 2 ý. `tags` dạng kebab-case.
- `sources` chỉ dùng https và các trang tài liệu trong danh sách cho phép (`src/lib/validateContent.ts`):
  MDN, react.dev, nextjs.org, web.dev, typescriptlang.org, threejs.org, w3.org, OWASP, Testing Library, Vitest, Playwright, developer.chrome.com, WHATWG, TC39.
- Câu nào chưa chắc đúng hoặc phụ thuộc phiên bản thì đặt `"needsReview": true`; app sẽ gắn nhãn “cần kiểm tra”.
- Thêm chủ đề mới: thêm vào `src/lib/topics.ts`, `scripts/validate-content.mts` và import trong `src/lib/content.ts`.

## Flashcard (SM-2)

- Chấm **Quên / Khó / Được / Dễ** ứng với điểm SM-2 là 1 / 3 / 4 / 5.
- Lịch ôn: 1 ngày → 6 ngày → khoảng cách trước × hệ số dễ (ease). Quên thì học lại từ đầu (1 ngày). Ease không thấp hơn 1,3.
- Thẻ “đã thuộc” khi khoảng cách ôn từ 21 ngày trở lên.
- Mỗi ngày đưa vào tối đa N thẻ mới (mặc định 10, đổi ở Cài đặt).
- Phím tắt: `Space` lật thẻ, `1`–`4` để chấm.

## Dữ liệu và sao lưu

- Toàn bộ tiến độ lưu ở `localStorage` (khoá `interview-prep:data`) và có số phiên bản để nâng cấp cấu trúc mà không mất dữ liệu.
- **Cài đặt → Tải file sao lưu** tạo file JSON. **Chọn file để khôi phục** sẽ kiểm tra file trước, rồi mới hỏi xác nhận thay thế dữ liệu.
- Repo không chứa dữ liệu cá nhân. Đừng commit file sao lưu.

## Cấu trúc

```
content/            câu hỏi (JSON, sửa tay được)
scripts/            validate-content.mts
src/app/            các trang: tổng quan, câu hỏi, flashcard, cài đặt
src/components/     AppShell (điều hướng), QuestionCard, UI dùng chung
src/lib/            sm2, queue, data (version + sao lưu), store (localStorage), filter, stats, content
```
