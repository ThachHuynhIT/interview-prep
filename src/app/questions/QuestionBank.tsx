'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useDeferredValue, useMemo, useState } from 'react'
import { QuestionCard } from '@/components/QuestionCard'
import { btn, field } from '@/components/ui'
import { ALL_TAGS, QUESTIONS } from '@/lib/content'
import { toggleStar } from '@/lib/data'
import { setData, useAppData } from '@/lib/store'
import { filterQuestions } from '@/lib/filter'
import { LEVELS, TOPICS } from '@/lib/topics'

const PAGE = 30

export function QuestionBank() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [text, setText] = useState(params.get('q') ?? '')
  const topic = params.get('topic') ?? ''
  const level = params.get('level') ?? ''
  const tag = params.get('tag') ?? ''
  const review = params.get('review') === '1'
  const starredOnly = params.get('starred') === '1'
  const data = useAppData()
  const starred = data?.starred
  const [limit, setLimit] = useState(PAGE)
  const deferredText = useDeferredValue(text)

  // Filters live in the URL so a filtered view can be bookmarked or opened from the dashboard.
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString())
    if (value) next.set(key, value)
    else next.delete(key)
    setLimit(PAGE)
    router.replace(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false })
  }

  const results = useMemo(() => {
    const list = filterQuestions(QUESTIONS, { text: deferredText, topic, level, tag, needsReviewOnly: review })
    return starredOnly ? list.filter((q) => starred?.includes(q.id)) : list
  }, [deferredText, topic, level, tag, review, starredOnly, starred])
  const tagsInView = useMemo(
    () => (topic ? [...new Set(QUESTIONS.filter((q) => q.topic === topic).flatMap((q) => q.tags))].sort() : ALL_TAGS),
    [topic],
  )
  const hasFilter = !!(text || topic || level || tag || review || starredOnly)

  return (
    <div>
      <div className="space-y-3 rounded-xl border border-border bg-surface p-3 sm:p-4">
        <label className="block">
          <span className="sr-only">Tìm câu hỏi</span>
          <input
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setLimit(PAGE)
            }}
            placeholder="Tìm: closure, CORS, useEffect…"
            className={field}
          />
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <label className="col-span-2 sm:col-span-1">
            <span className="mb-1 block text-sm text-muted">Chủ đề</span>
            <select value={topic} onChange={(e) => setParam('topic', e.target.value)} className={field}>
              <option value="">Tất cả</option>
              {TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-sm text-muted">Độ khó</span>
            <select value={level} onChange={(e) => setParam('level', e.target.value)} className={field}>
              <option value="">Tất cả</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-sm text-muted">Tag</span>
            <select value={tag} onChange={(e) => setParam('tag', e.target.value)} className={field}>
              <option value="">Tất cả</option>
              {tag && !tagsInView.includes(tag) && <option value={tag}>#{tag}</option>}
              {tagsInView.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-x-5">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[15px]">
              <input type="checkbox" checked={starredOnly} onChange={(e) => setParam('starred', e.target.checked ? '1' : '')} className="size-5 accent-[var(--accent)]" />
              Chỉ câu đã đánh dấu ⭐{starred ? ` (${starred.length})` : ''}
            </label>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[15px]">
              <input type="checkbox" checked={review} onChange={(e) => setParam('review', e.target.checked ? '1' : '')} className="size-5 accent-[var(--accent)]" />
              Chỉ câu cần kiểm tra lại
            </label>
          </div>
          {hasFilter && (
            <button
              type="button"
              className={`${btn.base} ${btn.ghost}`}
              onClick={() => {
                setText('')
                setLimit(PAGE)
                router.replace(pathname, { scroll: false })
              }}
            >
              Xoá bộ lọc
            </button>
          )}
        </div>
      </div>

      <p className="my-4 text-sm text-muted" aria-live="polite">
        {results.length} / {QUESTIONS.length} câu
      </p>

      {results.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted">Không có câu nào khớp bộ lọc.</p>
      ) : (
        <div className="space-y-3">
          {results.slice(0, limit).map((q) => (
            <QuestionCard
              key={q.id}
              q={q}
              onTag={(t) => setParam('tag', t)}
              starred={starred?.includes(q.id)}
              onStar={starred ? () => setData((d) => toggleStar(d, q.id)) : undefined}
            />
          ))}
        </div>
      )}
      {results.length > limit && (
        <button type="button" className={`${btn.base} ${btn.secondary} mt-4 w-full`} onClick={() => setLimit((n) => n + PAGE)}>
          Xem thêm ({results.length - limit} câu)
        </button>
      )}
    </div>
  )
}
