'use client'
import Link from 'next/link'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { KeyPoints, QuestionMeta, Sources } from '@/components/QuestionCard'
import { btn, Card, field, Loading } from '@/components/ui'
import { QUESTION_BY_ID, QUESTIONS } from '@/lib/content'
import { recordReview } from '@/lib/data'
import { dayString } from '@/lib/dates'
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

function days(n: number) {
  return n === 1 ? '1 ngày' : n < 30 ? `${n} ngày` : `${Math.round(n / 30)} tháng`
}

interface Session {
  queue: string[]
  index: number
  counts: Record<Grade, number>
  /** Ids already re-queued after "again", so a card comes back at most once per session. */
  requeued: string[]
}

export function Flashcards() {
  const data = useAppData()
  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState('')
  const [extraNew, setExtraNew] = useState(0)
  const [session, setSession] = useState<Session | null>(null)
  const [flipped, setFlipped] = useState(false)
  const flipRef = useRef<HTMLButtonElement>(null)
  const backRef = useRef<HTMLDivElement>(null)
  const today = dayString()

  const queue = useMemo(() => {
    if (!data) return null
    const ids = QUESTIONS.filter((q) => (!topic || q.topic === topic) && (!level || q.level === level)).map((q) => q.id)
    return buildQueue({ ids, cards: data.cards, today, newPerDay: data.settings.newPerDay + extraNew })
  }, [data, topic, level, today, extraNew])

  const currentId = session ? session.queue[session.index] : undefined
  const current = currentId ? QUESTION_BY_ID.get(currentId) : undefined
  const done = !!session && session.index >= session.queue.length

  const grade = (g: Grade) => {
    if (!session || !current || !data) return
    const next = review(data.cards[current.id], g, today)
    setData((d) => recordReview(d, current.id, g, next, today))
    const again = g === 'again' && !session.requeued.includes(current.id)
    setSession({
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
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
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

  if (!data || !queue) return <Loading />

  if (!session) {
    const total = queue.due.length + queue.fresh.length
    return (
      <div className="space-y-4">
        <Card>
          <div className="grid grid-cols-2 gap-2">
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
          </div>
          <p className="mt-4 text-[15px]">
            <strong className="text-2xl">{total}</strong> thẻ cho hôm nay: {queue.due.length} đến hạn, {queue.fresh.length} mới
            <span className="block text-sm text-muted">
              Giới hạn {data.settings.newPerDay + extraNew} thẻ mới/ngày, đã mở {queue.introducedToday} hôm nay.
            </span>
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={!total}
              className={`${btn.base} ${btn.primary} sm:min-w-48`}
              onClick={() => {
                setFlipped(false)
                setSession({ queue: [...queue.due, ...queue.fresh], index: 0, counts: { again: 0, hard: 0, good: 0, easy: 0 }, requeued: [] })
              }}
            >
              Bắt đầu ôn {total ? `(${total})` : ''}
            </button>
            {queue.fresh.length === 0 && (
              <button type="button" className={`${btn.base} ${btn.secondary}`} onClick={() => setExtraNew((n) => n + 10)}>
                Học thêm 10 thẻ mới
              </button>
            )}
          </div>
          {!total && <p className="mt-3 text-muted">Hôm nay không còn thẻ nào trong bộ lọc này. Có thể đổi chủ đề hoặc học thêm thẻ mới.</p>}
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
        <p className="mt-2 text-muted">Đã ôn {reviewed} lượt.</p>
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
          <Link href="/" className={`${btn.base} ${btn.secondary}`}>
            Về tổng quan
          </Link>
        </div>
      </Card>
    )
  }

  const preview = previewIntervals(data.cards[current.id], today)
  const position = Math.min(session.index + 1, session.queue.length)
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
        <span aria-live="polite">
          Thẻ {position} / {session.queue.length}
          {!data.cards[current.id] && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">mới</span>}
        </span>
        <button type="button" className={`${btn.base} ${btn.ghost} min-h-10 px-3`} onClick={() => setSession({ ...session, index: session.queue.length })}>
          Kết thúc
        </button>
      </div>
      <div className="mb-4 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full bg-accent transition-[width]" style={{ width: `${(session.index / session.queue.length) * 100}%` }} />
      </div>

      <Card className="min-h-64">
        <QuestionMeta q={current} />
        <h2 className="mt-3 text-xl font-medium leading-snug sm:text-2xl">{current.question}</h2>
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
                aria-label={`${GRADE_UI[g].label}, ôn lại sau ${days(preview[g])} (phím ${i + 1})`}
              >
                {GRADE_UI[g].label}
                <span className="text-xs font-normal opacity-80">{days(preview[g])}</span>
              </button>
            ))}
          </div>
        ) : (
          <button ref={flipRef} type="button" className={`${btn.base} ${btn.primary} w-full min-h-14 text-base`} onClick={() => setFlipped(true)}>
            Lật thẻ
          </button>
        )}
      </div>
    </div>
  )
}
