'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { btn, Card, CodeBlock, field, LevelBadge, Loading } from '@/components/ui'
import { recordMcq } from '@/lib/data'
import { dayString } from '@/lib/dates'
import { MCQ_BY_ID, MCQS } from '@/lib/mcq'
import { pickQuiz, type QuizMode, shuffle } from '@/lib/quiz'
import { setData, useAppData } from '@/lib/store'
import { LEVELS, TOPICS, topicLabel } from '@/lib/topics'

const MODES: { id: QuizMode; label: string }[] = [
  { id: 'random', label: 'Ngẫu nhiên' },
  { id: 'new', label: 'Chưa làm' },
  { id: 'wrong', label: 'Câu đang sai' },
]
const SIZES = [10, 20, 50] as const
const LETTERS = ['A', 'B', 'C', 'D']

interface Item {
  id: string
  /** Display order: order[i] is the index in `options` shown at position i. */
  order: number[]
  /** Displayed position the user picked, or null while unanswered. */
  picked: number | null
}

export function Quiz() {
  const data = useAppData()
  const params = useSearchParams()
  const [mode, setMode] = useState<QuizMode>(MODES.some((m) => m.id === params.get('mode')) ? (params.get('mode') as QuizMode) : 'random')
  const [topic, setTopic] = useState(params.get('topic') ?? '')
  const [level, setLevel] = useState('')
  const [size, setSize] = useState<number>(10)
  const [items, setItems] = useState<Item[] | null>(null)
  const [index, setIndex] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)
  const today = dayString()

  const ids = useMemo(() => MCQS.filter((q) => (!topic || q.topic === topic) && (!level || q.level === level)).map((q) => q.id), [topic, level])
  const available = useMemo(() => (data ? pickQuiz(ids, data.mcq, mode, Infinity).length : 0), [data, ids, mode])

  const startWith = (pick: string[]) => {
    setItems(pick.map((id) => ({ id, order: shuffle([0, 1, 2, 3]), picked: null })))
    setIndex(0)
  }

  const item = items?.[index]
  const q = item ? MCQ_BY_ID.get(item.id) : undefined
  const done = !!items && index >= items.length

  const answer = (position: number) => {
    if (!items || !item || !q || item.picked !== null) return
    const correct = item.order[position] === q.answer
    setData((d) => recordMcq(d, q.id, correct, today))
    setItems(items.map((it, i) => (i === index ? { ...it, picked: position } : it)))
  }
  const next = () => setIndex((i) => i + 1)

  useEffect(() => {
    if (!items) return
    if (item?.picked != null) resultRef.current?.focus()
    else headingRef.current?.focus()
  }, [items, item?.picked, index])

  // Keys: 1–4 or A–D pick an option, Enter/→ goes to the next question after answering.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!items || done || !item || e.altKey || e.ctrlKey || e.metaKey) return
    const tag = (e.target as HTMLElement).tagName
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
    const k = e.key.toLowerCase()
    const pos = /^[1-4]$/.test(k) ? Number(k) - 1 : /^[a-d]$/.test(k) ? k.charCodeAt(0) - 97 : -1
    if (pos >= 0 && item.picked === null) {
      e.preventDefault()
      answer(pos)
    } else if ((e.key === 'Enter' || e.key === 'ArrowRight') && item.picked !== null && tag !== 'BUTTON' && tag !== 'A') {
      e.preventDefault()
      next()
    }
  })
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  if (!data) return <Loading />

  if (!items) {
    const count = Math.min(size, available)
    return (
      <div className="space-y-4">
        <Card>
          <fieldset>
            <legend className="mb-2 text-sm text-muted">Chọn câu</legend>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((m) => (
                <label
                  key={m.id}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-1 text-center text-[15px] leading-tight has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${mode === m.id ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-border'}`}
                >
                  <input type="radio" name="quiz-mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="sr-only" />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <label className="col-span-2 sm:col-span-1">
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
            <label>
              <span className="mb-1 block text-sm text-muted">Số câu</span>
              <select value={size} onChange={(e) => setSize(Number(e.target.value))} className={field}>
                {SIZES.map((n) => (
                  <option key={n} value={n}>
                    {n} câu
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-4 text-[15px]">
            <strong className="text-2xl">{count}</strong> câu trong buổi này
            <span className="block text-sm text-muted">
              {available} câu khớp bộ lọc, đã làm {Object.keys(data.mcq).length}/{MCQS.length} câu.
            </span>
          </p>
          <button type="button" disabled={!count} className={`${btn.base} ${btn.primary} mt-4 w-full sm:w-auto sm:min-w-48`} onClick={() => startWith(pickQuiz(ids, data.mcq, mode, size))}>
            Bắt đầu {count ? `(${count} câu)` : ''}
          </button>
          {!count && (
            <p className="mt-3 text-muted">{mode === 'wrong' ? 'Không có câu nào đang sai. Tốt lắm!' : mode === 'new' ? 'Bạn đã làm hết các câu trong bộ lọc này.' : 'Không có câu nào khớp bộ lọc.'}</p>
          )}
        </Card>
        <p className="text-sm text-muted">
          Phím tắt: <kbd className="rounded border border-border px-1">1</kbd>–<kbd className="rounded border border-border px-1">4</kbd> hoặc{' '}
          <kbd className="rounded border border-border px-1">A</kbd>–<kbd className="rounded border border-border px-1">D</kbd> chọn đáp án,{' '}
          <kbd className="rounded border border-border px-1">Enter</kbd> sang câu tiếp.
        </p>
      </div>
    )
  }

  if (done || !item || !q) {
    const wrong = items.filter((it) => {
      const m = MCQ_BY_ID.get(it.id)
      return m && it.picked !== null && it.order[it.picked] !== m.answer
    })
    const answered = items.filter((it) => it.picked !== null).length
    const right = answered - wrong.length
    return (
      <div className="space-y-4">
        <Card className="text-center">
          <h2 className="text-xl font-semibold">Kết quả</h2>
          <p className="mt-2 text-4xl font-semibold tabular-nums">
            {right}/{answered}
          </p>
          <p className="text-muted">{answered ? `${Math.round((right / answered) * 100)}% đúng` : 'Chưa trả lời câu nào'}</p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            {wrong.length > 0 && (
              <button type="button" className={`${btn.base} ${btn.primary}`} onClick={() => startWith(wrong.map((w) => w.id))}>
                Làm lại {wrong.length} câu sai
              </button>
            )}
            <button type="button" className={`${btn.base} ${btn.secondary}`} onClick={() => setItems(null)}>
              Buổi mới
            </button>
            <Link href="/progress/" className={`${btn.base} ${btn.secondary}`}>
              Xem tiến độ
            </Link>
          </div>
        </Card>
        {wrong.length > 0 && (
          <section aria-labelledby="wrong-h">
            <h2 id="wrong-h" className="mb-2 text-lg font-semibold">
              Câu trả lời sai
            </h2>
            <ul className="space-y-3">
              {wrong.map((w) => {
                const m = MCQ_BY_ID.get(w.id)!
                return (
                  <li key={w.id} className="rounded-xl border border-border bg-surface p-4">
                    <p className="font-medium [overflow-wrap:anywhere]">{m.question}</p>
                    <p className="mt-2 text-sm text-danger [overflow-wrap:anywhere]">Bạn chọn: {m.options[w.order[w.picked!]]}</p>
                    <p className="text-sm text-accent [overflow-wrap:anywhere]">Đáp án: {m.options[m.answer]}</p>
                    <p className="mt-2 text-sm text-muted [overflow-wrap:anywhere]">{m.explanation}</p>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>
    )
  }

  const answeredNow = item.picked !== null
  const isRight = answeredNow && item.order[item.picked!] === q.answer
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
        <span aria-live="polite">
          Câu {index + 1} / {items.length}
        </span>
        <button type="button" className={`${btn.base} ${btn.ghost} px-3`} onClick={() => setIndex(items.length)}>
          Kết thúc
        </button>
      </div>
      <div className="mb-4 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full bg-accent transition-[width]" style={{ width: `${(index / items.length) * 100}%` }} />
      </div>

      <Card className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>{topicLabel(q.topic)}</span>
          <LevelBadge level={q.level} />
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="mt-2 text-lg font-medium leading-snug outline-none [overflow-wrap:anywhere] sm:text-xl">
          {q.question}
        </h2>
        {q.code && <CodeBlock code={q.code} />}

        <ol className="mt-4 space-y-2" aria-label="Các đáp án">
          {item.order.map((optIndex, pos) => {
            const isAnswer = optIndex === q.answer
            const isPicked = item.picked === pos
            const state = !answeredNow ? 'idle' : isAnswer ? 'right' : isPicked ? 'wrong' : 'dim'
            const cls = {
              idle: 'border-border bg-surface hover:border-accent',
              right: 'border-accent bg-accent-soft',
              wrong: 'border-danger bg-danger/10',
              dim: 'border-border bg-surface opacity-60',
            }[state]
            return (
              <li key={pos}>
                <button
                  type="button"
                  disabled={answeredNow}
                  onClick={() => answer(pos)}
                  className={`flex min-h-12 w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-[15px] disabled:cursor-default ${cls}`}
                  aria-label={`${LETTERS[pos]}. ${q.options[optIndex]}${state === 'right' ? ' (đáp án đúng)' : state === 'wrong' ? ' (bạn chọn, sai)' : ''}`}
                >
                  <span className="mt-px font-semibold text-muted" aria-hidden>
                    {LETTERS[pos]}
                  </span>
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{q.options[optIndex]}</span>
                  {state === 'right' && <span aria-hidden className="text-accent">✓</span>}
                  {state === 'wrong' && <span aria-hidden className="text-danger">✗</span>}
                </button>
              </li>
            )
          })}
        </ol>

        {answeredNow && (
          <div ref={resultRef} tabIndex={-1} className={`mt-4 rounded-lg border p-3 outline-none ${isRight ? 'border-accent/50 bg-accent-soft' : 'border-danger/50 bg-danger/10'}`} role="status">
            <p className={`font-semibold ${isRight ? 'text-accent' : 'text-danger'}`}>{isRight ? 'Chính xác!' : 'Chưa đúng.'}</p>
            <p className="mt-1 text-[15px] [overflow-wrap:anywhere]">{q.explanation}</p>
            {q.sources.length > 0 && (
              <p className="mt-2 flex flex-wrap gap-x-3 text-sm">
                {q.sources.map((s) => (
                  <a key={s} href={s} target="_blank" rel="noopener noreferrer" className="break-all text-accent underline underline-offset-2">
                    {new URL(s).hostname.replace(/^www\./, '')}
                  </a>
                ))}
              </p>
            )}
          </div>
        )}
      </Card>

      {answeredNow && (
        <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] -mx-4 mt-4 border-t border-border bg-bg px-4 py-3 md:bottom-0 md:border-t-0">
          <button type="button" className={`${btn.base} ${btn.primary} min-h-12 w-full`} onClick={next}>
            {index + 1 < items.length ? 'Câu tiếp' : 'Xem kết quả'}
          </button>
        </div>
      )}
    </div>
  )
}
