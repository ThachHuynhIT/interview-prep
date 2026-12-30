# Interview Prep

Web app ôn phỏng vấn Frontend Engineer (React/TypeScript): ngân hàng câu hỏi và flashcard lặp lại ngắt quãng (SM-2).
Chạy tĩnh hoàn toàn, không backend, không gọi API AI. Dữ liệu học của bạn chỉ nằm trong `localStorage` của trình duyệt.

**Bản online:** https://thachhuynhit.github.io/interview-prep/

> Đã có: ngân hàng câu hỏi tự luận, **trắc nghiệm** (ngẫu nhiên / chưa làm / câu đang sai, có giải thích), flashcard SM-2 với 4 chế độ ôn, trang tiến độ, sao lưu/khôi phục.
> Sắp làm: phỏng vấn thử + kho STAR, luyện code.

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

## Deploy GitHub Pages

Mỗi lần push lên nhánh `main`, workflow `.github/workflows/deploy.yml` sẽ kiểm tra content, chạy test, build với
`PAGES_BASE_PATH=/<tên-repo>` rồi deploy thư mục `out/`.

Lần đầu: vào **Settings → Pages → Source: GitHub Actions** (hoặc `gh api -X POST repos/<owner>/<repo>/pages -f build_type=workflow`).

Lưu ý: tiến độ ở bản online (`*.github.io`) và bản chạy local (`localhost:5320`) là **hai kho localStorage riêng**.
Muốn chuyển, dùng **Cài đặt → Tải file sao lưu** ở bên này rồi **Khôi phục** ở bên kia.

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

## Trắc nghiệm

Câu trắc nghiệm nằm ở `content/mcq/<chủ-đề>.json`: `id` bắt đầu bằng `mcq-`, đúng 4 `options`, `answer` là vị trí đáp án đúng (0–3),
`explanation` giải thích vì sao. App xáo trộn thứ tự đáp án mỗi lần hiện. Phím tắt `1`–`4` hoặc `A`–`D`, `Enter` sang câu tiếp.

## Flashcard (SM-2)

- Chấm **Quên / Khó / Được / Dễ** ứng với điểm SM-2 là 1 / 3 / 4 / 5.
- Lịch ôn: 1 ngày → 6 ngày → khoảng cách trước × hệ số dễ (ease). Quên thì học lại từ đầu (1 ngày). Ease không thấp hơn 1,3.
- Thẻ “đã thuộc” khi khoảng cách ôn từ 21 ngày trở lên.
- Mỗi ngày đưa vào tối đa N thẻ mới (mặc định 10, đổi ở Cài đặt).
- Phím tắt: `Space` lật thẻ, `1`–`4` để chấm.
- Chế độ **Thẻ yếu**, **Đã đánh dấu ⭐** và **Ôn tự do** không đổi lịch SM-2, nhưng vẫn được tính vào trang Tiến độ.

## Tiến độ

Chuỗi ngày ôn liên tiếp và kỷ lục, biểu đồ lượt trả lời 30 ngày, chủ đề yếu nhất (tỉ lệ chấm Quên/Khó trong 60 ngày,
cần ít nhất 5 lượt), lịch thẻ đến hạn 7 ngày tới, và mức thuộc theo từng chủ đề.

## Dữ liệu và sao lưu

- Toàn bộ tiến độ lưu ở `localStorage` (khoá `interview-prep:data`) và có số phiên bản để nâng cấp cấu trúc mà không mất dữ liệu.
- **Cài đặt → Tải file sao lưu** tạo file JSON. **Chọn file để khôi phục** sẽ kiểm tra file trước, rồi mới hỏi xác nhận thay thế dữ liệu.
- Repo không chứa dữ liệu cá nhân. Đừng commit file sao lưu.

## Cấu trúc

```
content/            câu hỏi (JSON, sửa tay được)
scripts/            validate-content.mts
src/app/            các trang: tổng quan, câu hỏi, flashcard, tiến độ, cài đặt
src/components/     AppShell (điều hướng), QuestionCard, UI dùng chung
src/lib/            sm2, queue, data (version + sao lưu), store (localStorage), filter, stats, progress, content
```
