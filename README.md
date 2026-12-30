# Interview Prep

Web app ôn phỏng vấn Frontend Engineer (React/TypeScript): 334 câu hỏi tự luận + 239 câu trắc nghiệm (18 chủ đề),
flashcard lặp lại ngắt quãng (SM-2), trắc nghiệm có giải thích và trang tiến độ.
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
| `pnpm test` | Chạy test Vitest (SM-2, hàng đợi ôn, sao lưu/khôi phục + migrate, lọc, tiến độ, trắc nghiệm, content) |
| `pnpm validate:content` | Kiểm tra toàn bộ `content/*.json` và `content/mcq/*.json` |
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
`explanation` giải thích vì sao; `code`, `sources`, `needsReview` giống câu tự luận. App xáo trộn thứ tự đáp án mỗi lần hiện.
Phím tắt `1`–`4` hoặc `A`–`D`, `Enter` sang câu tiếp.

- Chế độ: **Ngẫu nhiên**, **Chưa làm**, **Câu đang sai** (lần trả lời gần nhất sai). Lọc theo chủ đề, cấp độ; mỗi lượt 10 / 20 / 50 câu.
- Hết lượt có nút **Làm lại N câu sai**. Kết quả lưu vào `mcq` (đúng/sai từng câu) và `mcqLog` (tính vào biểu đồ hoạt động).
- Thêm file chủ đề mới: import trong `src/lib/mcq.ts`.

## Flashcard (SM-2)

- Chấm **Quên / Khó / Được / Dễ** ứng với điểm SM-2 là 1 / 3 / 4 / 5.
- Lịch ôn: 1 ngày → 6 ngày → khoảng cách trước × hệ số dễ (ease). Quên thì học lại từ đầu (1 ngày). Ease không thấp hơn 1,3.
- Thẻ “đã thuộc” khi khoảng cách ôn từ 21 ngày trở lên.
- Mỗi ngày đưa vào tối đa N thẻ mới (mặc định 10, đổi ở Cài đặt).
- Phím tắt: `Space` lật thẻ, `1`–`4` để chấm.
- Chế độ **Thẻ yếu**, **Đã đánh dấu ⭐** và **Ôn tự do** không đổi lịch SM-2, nhưng vẫn được tính vào trang Tiến độ.

## Tiến độ

Chuỗi ngày ôn liên tiếp và kỷ lục, biểu đồ lượt trả lời 30 ngày (flashcard + trắc nghiệm), chủ đề yếu nhất (tỉ lệ chấm Quên/Khó
trong 60 ngày, cần ít nhất 5 lượt), lịch thẻ đến hạn 7 ngày tới, tỉ lệ đúng trắc nghiệm theo chủ đề, và mức thuộc theo từng chủ đề.

## Dữ liệu và sao lưu

- Toàn bộ tiến độ lưu ở `localStorage` (khoá `interview-prep:data`, giao diện sáng/tối ở `interview-prep:theme`) và có số phiên bản
  (hiện là 3; `migrate` trong `src/lib/data.ts` nâng v1 → v2 → v3) để nâng cấp cấu trúc mà không mất dữ liệu.
- **Cài đặt → Tải file sao lưu** tạo file JSON. **Chọn file để khôi phục** sẽ kiểm tra file trước, rồi mới hỏi xác nhận thay thế dữ liệu.
- Repo không chứa dữ liệu cá nhân. Đừng commit file sao lưu.

## Cấu trúc

```
content/            câu hỏi tự luận (JSON, sửa tay được)
content/mcq/        câu trắc nghiệm (JSON)
scripts/            validate-content.mts
docs/HANDOFF.md     trạng thái hiện tại + việc tiếp theo (đọc đầu tiên khi tiếp tục phát triển)
src/app/            các trang: tổng quan, câu hỏi, flashcard, trắc nghiệm (quiz), tiến độ, cài đặt
src/components/     AppShell (điều hướng), QuestionCard, icons, UI dùng chung
src/lib/            sm2, queue, data (version + migrate + sao lưu), store (localStorage), filter, stats, progress,
                    quiz (chọn câu + tỉ lệ đúng), content, mcq, validateContent
.github/workflows/  deploy.yml (GitHub Pages)
```
