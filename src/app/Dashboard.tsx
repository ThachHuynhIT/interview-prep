'use client'
import Link from 'next/link'
import { useMemo } from 'react'
import { btn, Card, Loading } from '@/components/ui'
import { QUESTIONS } from '@/lib/content'
import { MCQS } from '@/lib/mcq'
import { dayString } from '@/lib/dates'
import { weakCardIds } from '@/lib/progress'
import { buildQueue } from '@/lib/queue'
import { topicStats } from '@/lib/stats'
import { getLoadError, useAppData } from '@/lib/store'
import { TOPICS } from '@/lib/topics'

export function Dashboard() {
  const data = useAppData()
  const today = dayString()
  const view = useMemo(() => {
    if (!data) return null
    const queue = buildQueue({ ids: QUESTIONS.map((q) => q.id), cards: data.cards, today, newPerDay: data.settings.newPerDay })
    const stats = topicStats(QUESTIONS, data, today)
    return {
      queue,
      stats,
      learned: Object.values(stats).reduce((n, s) => n + s.learned, 0),
      reviewedToday: data.reviews.filter((r) => r.day === today).length,
      weak: weakCardIds(data.cards, data.reviews, QUESTIONS.map((q) => q.id)).length,
    }
  }, [data, today])

  if (!data || !view) return <Loading />
  const { queue, stats } = view
  const todo = queue.due.length + queue.fresh.length
  const mastered = Object.values(stats).reduce((n, s) => n + s.mastered, 0)
  const needsReview = QUESTIONS.filter((q) => q.needsReview).length
  const loadError = getLoadError()

  return (
    <div className="space-y-5">
      {loadError && (
        <p role="alert" className="rounded-xl border border-danger/40 p-4 text-danger">
          {loadError} Bạn có thể khôi phục từ file sao lưu ở trang Cài đặt.
        </p>
      )}

      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted">Hôm nay cần ôn</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight">
            {todo} <span className="text-lg font-normal text-muted">thẻ</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            {queue.due.length} thẻ đến hạn · {queue.fresh.length} thẻ mới
            {view.reviewedToday > 0 && ` · đã ôn ${view.reviewedToday} lượt hôm nay`}
          </p>
        </div>
        <Link href="/flashcards/" className={`${btn.base} ${btn.primary} w-full sm:w-auto`}>
          {todo ? 'Bắt đầu ôn' : 'Mở flashcard'}
        </Link>
      </Card>

      <nav aria-label="Ôn tập nhanh" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { href: '/flashcards/?mode=weak', label: 'Thẻ yếu', sub: `${view.weak} thẻ` },
          { href: '/flashcards/?mode=starred', label: 'Đánh dấu ⭐', sub: `${data.starred.length} câu` },
          { href: '/quiz/', label: 'Trắc nghiệm', sub: `${Object.keys(data.mcq).length}/${MCQS.length} câu` },
          { href: '/progress/', label: 'Tiến độ', sub: 'xem chi tiết' },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="flex min-h-14 flex-col items-center justify-center rounded-xl border border-border bg-surface px-1 text-center hover:border-accent">
            <span className="text-[15px] font-medium leading-tight">{l.label}</span>
            <span className="text-xs text-muted">{l.sub}</span>
          </Link>
        ))}
      </nav>

      <dl className="grid grid-cols-3 gap-3">
        {[
          ['Câu hỏi', QUESTIONS.length],
          ['Đã học', view.learned],
          ['Đã thuộc', mastered],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-surface p-3 text-center sm:p-4">
            <dt className="text-xs text-muted sm:text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="topics-h">
        <h2 id="topics-h" className="mb-3 text-lg font-semibold">
          Theo chủ đề
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {TOPICS.map((t) => {
            const s = stats[t.id] ?? { total: 0, learned: 0, mastered: 0, due: 0 }
            const pct = s.total ? Math.round((s.mastered / s.total) * 100) : 0
            const learnedPct = s.total ? Math.round((s.learned / s.total) * 100) : 0
            return (
              <li key={t.id}>
                <Link href={`/questions/?topic=${t.id}`} className="block rounded-xl border border-border bg-surface p-3 hover:border-accent">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium">{t.label}</span>
                    <span className="shrink-0 text-sm text-muted">
                      {s.due > 0 && <span className="mr-2 font-medium text-accent">{s.due} đến hạn</span>}
                      {s.total} câu
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`Đã học ${learnedPct}%, đã thuộc ${pct}%`}>
                    <div className="relative h-full">
                      <div className="absolute inset-y-0 left-0 bg-accent/35" style={{ width: `${learnedPct}%` }} />
                      <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-muted">
                    Đã học {s.learned} · đã thuộc {s.mastered}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {needsReview > 0 && (
        <p className="text-sm text-muted">
          {needsReview} câu được đánh dấu{' '}
          <Link href="/questions/?review=1" className="text-accent underline underline-offset-2">
            cần kiểm tra lại
          </Link>{' '}
          vì nội dung chưa chắc chắn hoặc phụ thuộc phiên bản.
        </p>
      )}
    </div>
  )
}
