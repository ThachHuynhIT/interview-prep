'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { KeyPoints, QuestionMeta, Sources, StarButton } from '@/components/QuestionCard'
import { btn, Card, field, Loading } from '@/components/ui'
import { QUESTION_BY_ID, QUESTIONS } from '@/lib/content'
import { recordPractice, recordReview, toggleStar } from '@/lib/data'
import { dayString } from '@/lib/dates'
import { weakCardIds } from '@/lib/progress'
import { buildQueue } from '@/lib/queue'
import { type Grade, GRADES, previewIntervals, review } from '@/lib/sm2'
import { setData, useAppData } from '@/lib/store'
import { LEVELS, TOPICS } from '@/lib/topics'

const GRADE_UI: Record<Grade, { label: string; cls: string }> = {
  again: { label: 'Quên', cls: 'border-danger/50 text-danger hover:bg-danger/10' },
  hard: { label: 'Khó', cls: 'border-warn/50 text-warn hover:bg-warn-soft' },
  good: { label: 'Được', cls: 'border-accent/50 text-accent hover:bg-accent-soft' },
  easy: { label: 'Dễ', cls: 'border-border text-text hover:bg-surface-2' },
}

export type Mode = 'due' | 'weak' | 'starred' | 'practice'
const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'due', label: 'Theo lịch', hint: 'Thẻ đến hạn + thẻ mới, lên lịch theo SM-2.' },
  { id: 'weak', label: 'Thẻ yếu', hint: 'Thẻ từng quên, hệ số dễ thấp hoặc lần gần nhất chấm Quên/Khó.' },
  { id: 'starred', label: 'Đã đánh dấu', hint: 'Các câu bạn đã gắn ⭐.' },
  { id: 'practice', label: 'Ôn tự do', hint: 'Chọn ngẫu nhiên theo chủ đề và độ khó.' },
]
const SIZES = [10, 20, 50] as const

function days(n: number) {
  return n === 1 ? '1 ngày' : n < 30 ? `${n} ngày` : `${Math.round(n / 30)} tháng`
}

/** Random order for practice sessions (Fisher–Yates). */
function shuffle<T>(items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

interface Session {
  mode: Mode
  queue: string[]
  index: number
  counts: Record<Grade, number>
  /** Ids already re-queued after "again", so a card comes back at most once per session. */
  requeued: string[]
}

export function Flashcards() {
  const data = useAppData()
  const params = useSearchParams()
  const initialMode = MODES.some((m) => m.id === params.get('mode')) ? (params.get('mode') as Mode) : 'due'
  const [mode, setMode] = useState<Mode>(initialMode)
  const [topic, setTopic] = useState(params.get('topic') ?? '')
  const [level, setLevel] = useState('')
  const [size, setSize] = useState<number>(20)
  const [extraNew, setExtraNew] = useState(0)
  const [session, setSession] = useState<Session | null>(null)
  const [flipped, setFlipped] = useState(false)
  const flipRef = useRef<HTMLButtonElement>(null)
  const backRef = useRef<HTMLDivElement>(null)
  const today = dayString()

  const pool = useMemo(
    () => QUESTIONS.filter((q) => (!topic || q.topic === topic) && (!level || q.level === level)).map((q) => q.id),
    [topic, level],
  )

  const candidates = useMemo(() => {
    if (!data) return null
    if (mode === 'due') {
      const q = buildQueue({ ids: pool, cards: data.cards, today, newPerDay: data.settings.newPerDay + extraNew })
      return { ids: [...q.due, ...q.fresh], due: q.due.length, fresh: q.fresh.length, introducedToday: q.introducedToday }
    }
    if (mode === 'weak') return { ids: weakCardIds(data.cards, data.reviews, pool) }
    if (mode === 'starred') return { ids: pool.filter((id) => data.starred.includes(id)) }
    return { ids: pool }
  }, [data, mode, pool, today, extraNew])

  const currentId = session ? session.queue[session.index] : undefined
  const current = currentId ? QUESTION_BY_ID.get(currentId) : undefined
  const done = !!session && session.index >= session.queue.length

  const start = () => {
    if (!candidates) return
    const ids = mode === 'due' ? candidates.ids : mode === 'practice' ? shuffle(candidates.ids).slice(0, size) : candidates.ids.slice(0, size)
    setFlipped(false)
    setSession({ mode, queue: ids, index: 0, counts: { again: 0, hard: 0, good: 0, easy: 0 }, requeued: [] })
  }

  const grade = (g: Grade) => {
    if (!session || !current || !data) return
    if (session.mode === 'due') {
      const next = review(data.cards[current.id], g, today)
      setData((d) => recordReview(d, current.id, g, next, today))
    } else {
      setData((d) => recordPractice(d, current.id, g, today))
    }
    const again = g === 'again' && !session.requeued.includes(current.id)
    setSession({
      ...session,
      queue: again ? [...session.queue, current.id] : session.queue,
      index: session.index + 1,
      counts: { ...session.counts, [g]: session.counts[g] + 1 },
      requeued: again ? [...session.requeued, current.id] : session.requeued,
    })
    setFlipped(false)
  }

  // Keep keyboard focus on the card: the answer after flipping, the flip button for the next card.
  useEffect(() => {
    if (!session) return
    if (flipped) backRef.current?.focus()
    else flipRef.current?.focus()
  }, [flipped, session])

  // Space/Enter flips, 1–4 grades. Ignored while typing in a form control.
  const onGradeKey = useEffectEvent((g: Grade) => grade(g))
  useEffect(() => {
    if (!session || done) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || (tag === 'BUTTON' && e.key === 'Enter')) return
      if (!flipped && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault()
        setFlipped(true)
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault()
        onGradeKey(GRADES[Number(e.key) - 1])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session, done, flipped])

  if (!data || !candidates) return <Loading />

  if (!session) {
    const total = mode === 'due' ? candidates.ids.length : Math.min(size, candidates.ids.length)
    const modeInfo = MODES.find((m) => m.id === mode)!
    return (
      <div className="space-y-4">
        <Card>
          <fieldset>
            <legend className="mb-2 text-sm text-muted">Chế độ ôn</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MODES.map((m) => (
                <label
                  key={m.id}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-2 text-center text-[15px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${mode === m.id ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-border'}`}
                >
                  <input type="radio" name="mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="sr-only" />
                  {m.label}
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">
              {modeInfo.hint}
              {mode !== 'due' && ' Không làm thay đổi lịch ôn SM-2, nhưng vẫn được tính vào trang Tiến độ.'}
            </p>
          </fieldset>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <label>
              <span className="mb-1 block text-sm text-muted">Chủ đề</span>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className={field}>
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
              <select value={level} onChange={(e) => setLevel(e.target.value)} className={field}>
                <option value="">Tất cả</option>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            {mode !== 'due' && (
              <label className="col-span-2 sm:col-span-1">
                <span className="mb-1 block text-sm text-muted">Số thẻ</span>
                <select value={size} onChange={(e) => setSize(Number(e.target.value))} className={field}>
                  {SIZES.map((n) => (
                    <option key={n} value={n}>
                      {n} thẻ
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <p className="mt-4 text-[15px]">
            {mode === 'due' ? (
              <>
                <strong className="text-2xl">{total}</strong> thẻ cho hôm nay: {candidates.due} đến hạn, {candidates.fresh} mới
                <span className="block text-sm text-muted">
                  Giới hạn {data.settings.newPerDay + extraNew} thẻ mới/ngày, đã mở {candidates.introducedToday} hôm nay.
                </span>
              </>
            ) : (
              <>
                <strong className="text-2xl">{total}</strong> thẻ trong buổi này
                <span className="block text-sm text-muted">Có {candidates.ids.length} thẻ khớp bộ lọc.</span>
              </>
            )}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button type="button" disabled={!total} className={`${btn.base} ${btn.primary} sm:min-w-48`} onClick={start}>
              Bắt đầu ôn {total ? `(${total})` : ''}
            </button>
            {mode === 'due' && candidates.fresh === 0 && (
              <button type="button" className={`${btn.base} ${btn.secondary}`} onClick={() => setExtraNew((n) => n + 10)}>
                Học thêm 10 thẻ mới
              </button>
            )}
          </div>
          {!total && (
            <p className="mt-3 text-muted">
              {mode === 'due'
                ? 'Hôm nay không còn thẻ nào trong bộ lọc này. Có thể đổi chủ đề, học thêm thẻ mới, hoặc chọn “Ôn tự do”.'
                : mode === 'weak'
                  ? 'Chưa có thẻ yếu. Thẻ sẽ vào đây khi bạn chấm Quên/Khó.'
                  : mode === 'starred'
                    ? 'Chưa có câu nào được gắn ⭐. Gắn ⭐ ở trang Câu hỏi hoặc ngay trên thẻ.'
                    : 'Không có câu nào khớp bộ lọc.'}
            </p>
          )}
        </Card>
        <p className="text-sm text-muted">
          Phím tắt: <kbd className="rounded border border-border px-1">Space</kbd> lật thẻ, <kbd className="rounded border border-border px-1">1</kbd>–
          <kbd className="rounded border border-border px-1">4</kbd> chấm Quên / Khó / Được / Dễ.
        </p>
      </div>
    )
  }

  if (done || !current) {
    const reviewed = GRADES.reduce((n, g) => n + session.counts[g], 0)
    return (
      <Card className="text-center">
        <h2 className="text-xl font-semibold">Xong buổi ôn 🎉</h2>
        <p className="mt-2 text-muted">Đã trả lời {reviewed} lượt.</p>
        <ul className="mx-auto mt-4 grid max-w-sm grid-cols-4 gap-2 text-sm">
          {GRADES.map((g) => (
            <li key={g} className="rounded-lg bg-surface-2 p-2">
              <span className="block text-lg font-semibold">{session.counts[g]}</span>
              {GRADE_UI[g].label}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" className={`${btn.base} ${btn.primary}`} onClick={() => setSession(null)}>
            Ôn tiếp
          </button>
          <Link href="/progress/" className={`${btn.base} ${btn.secondary}`}>
            Xem tiến độ
          </Link>
        </div>
      </Card>
    )
  }

  const preview = previewIntervals(data.cards[current.id], today)
  const position = Math.min(session.index + 1, session.queue.length)
  const isNew = !data.cards[current.id]
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
        <span aria-live="polite">
          Thẻ {position} / {session.queue.length}
          {session.mode === 'due' && isNew && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">mới</span>}
          {session.mode !== 'due' && <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs">{MODES.find((m) => m.id === session.mode)?.label}</span>}
        </span>
        <button type="button" className={`${btn.base} ${btn.ghost} min-h-10 px-3`} onClick={() => setSession({ ...session, index: session.queue.length })}>
          Kết thúc
        </button>
      </div>
      <div className="mb-4 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full bg-accent transition-[width]" style={{ width: `${(session.index / session.queue.length) * 100}%` }} />
      </div>

      <Card className="min-h-64 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <QuestionMeta q={current} />
          <StarButton starred={data.starred.includes(current.id)} onToggle={() => setData((d) => toggleStar(d, current.id))} />
        </div>
        <h2 className="mt-2 text-xl font-medium leading-snug [overflow-wrap:anywhere] sm:text-2xl">{current.question}</h2>
        {flipped ? (
          <div ref={backRef} tabIndex={-1} className="mt-5 border-t border-border pt-4 outline-none" aria-label="Ý chính cần nói">
            <KeyPoints q={current} />
            <Sources q={current} />
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted">Trả lời thành tiếng bằng tiếng Anh trước, rồi lật thẻ để so.</p>
        )}
      </Card>

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] -mx-4 mt-4 border-t border-border bg-bg px-4 py-3 md:bottom-0 md:border-t-0">
        {flipped ? (
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Tự chấm">
            {GRADES.map((g, i) => (
              <button
                key={g}
                type="button"
                onClick={() => grade(g)}
                className={`flex min-h-14 flex-col items-center justify-center rounded-lg border bg-surface px-1 text-[15px] font-medium ${GRADE_UI[g].cls}`}
                aria-label={
                  session.mode === 'due'
                    ? `${GRADE_UI[g].label}, ôn lại sau ${days(preview[g])} (phím ${i + 1})`
                    : `${GRADE_UI[g].label} (phím ${i + 1})`
                }
              >
                {GRADE_UI[g].label}
                {session.mode === 'due' && <span className="text-xs font-normal opacity-80">{days(preview[g])}</span>}
              </button>
            ))}
          </div>
        ) : (
          <button ref={flipRef} type="button" className={`${btn.base} ${btn.primary} min-h-14 w-full text-base`} onClick={() => setFlipped(true)}>
            Lật thẻ
          </button>
        )}
      </div>
    </div>
  )
}
