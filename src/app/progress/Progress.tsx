'use client'
import Link from 'next/link'
import { useMemo } from 'react'
import { btn, Card, Loading } from '@/components/ui'
import { QUESTIONS } from '@/lib/content'
import { MCQS } from '@/lib/mcq'
import { quizAccuracy } from '@/lib/quiz'
import { addDays, dayString } from '@/lib/dates'
import { activityByDay, dueForecast, streaks, weakCardIds, weakTopics } from '@/lib/progress'
import { topicStats } from '@/lib/stats'
import { useAppData } from '@/lib/store'
import { TOPICS, topicLabel } from '@/lib/topics'
import { ActivityChart } from './ActivityChart'

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

function dayLabel(day: string, today: string) {
  if (day === today) return 'Hôm nay'
  if (day === addDays(today, 1)) return 'Ngày mai'
  const [y, m, d] = day.split('-').map(Number)
  return `${WEEKDAY[new Date(y, m - 1, d).getDay()]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}

export function Progress() {
  const data = useAppData()
  const today = dayString()
  const v = useMemo(() => {
    if (!data) return null
    const ids = QUESTIONS.map((q) => q.id)
    const stats = topicStats(QUESTIONS, data, today)
    // Activity and streaks count both flashcard answers and quiz answers.
    const studyLog = [...data.reviews, ...data.mcqLog]
    const activity = activityByDay(studyLog, today, 30)
    return {
      stats,
      activity,
      streak: streaks(studyLog, today),
      quiz: quizAccuracy(MCQS, data.mcq),
      quizWrong: MCQS.filter((q) => data.mcq[q.id] && !data.mcq[q.id].lastCorrect).length,
      weak: weakTopics(QUESTIONS, data.reviews, today),
      forecast: dueForecast(data.cards, new Set(ids), today, 7),
      weakCards: weakCardIds(data.cards, data.reviews, ids).length,
      answers30: activity.reduce((n, d) => n + d.count, 0),
      mastered: Object.values(stats).reduce((n, s) => n + s.mastered, 0),
      learned: Object.values(stats).reduce((n, s) => n + s.learned, 0),
    }
  }, [data, today])

  if (!data || !v) return <Loading />
  const maxForecast = Math.max(1, ...v.forecast.map((f) => f.count))
  const empty = data.reviews.length === 0 && data.mcqLog.length === 0

  return (
    <div className="space-y-5">
      {empty && (
        <Card>
          <p>Chưa có lượt ôn nào. Ôn vài thẻ flashcard hoặc làm trắc nghiệm, số liệu sẽ xuất hiện ở đây.</p>
          <Link href="/flashcards/" className={`${btn.base} ${btn.primary} mt-3`}>
            Mở flashcard
          </Link>
        </Card>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Chuỗi ngày ôn', `${v.streak.current}`, 'ngày liên tiếp'],
          ['Kỷ lục', `${v.streak.best}`, 'ngày'],
          ['Đã thuộc', `${v.mastered}`, `/ ${QUESTIONS.length} câu`],
          ['30 ngày qua', `${v.answers30}`, 'lượt trả lời'],
        ].map(([label, value, unit]) => (
          <div key={label} className="rounded-xl border border-border bg-surface p-3 sm:p-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1">
              <span className="text-2xl font-semibold tabular-nums">{value}</span> <span className="text-sm text-muted">{unit}</span>
            </dd>
          </div>
        ))}
      </dl>

      <Card>
        <h2 className="mb-3 text-lg font-semibold">Hoạt động</h2>
        <ActivityChart data={v.activity} />
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="text-lg font-semibold">Chủ đề yếu nhất</h2>
          <p className="mt-1 text-sm text-muted">Tỉ lệ chấm Quên/Khó trong 60 ngày, chỉ tính chủ đề có từ 5 lượt.</p>
          {v.weak.length === 0 ? (
            <p className="mt-3 text-muted">Chưa đủ dữ liệu.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {v.weak.slice(0, 5).map((w) => (
                <li key={w.topic} className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{topicLabel(w.topic)}</span>
                    <span className="text-sm text-muted">
                      {Math.round(w.difficulty * 100)}% khó · {w.answers} lượt
                    </span>
                  </span>
                  <Link href={`/flashcards/?mode=practice&topic=${w.topic}`} className={`${btn.base} ${btn.secondary} shrink-0 px-3`} aria-label={`Ôn tự do chủ đề ${topicLabel(w.topic)}`}>
                    Ôn
                  </Link>
                </li>
              ))}
            </ol>
          )}
          {v.weakCards > 0 && (
            <Link href="/flashcards/?mode=weak" className={`${btn.base} ${btn.primary} mt-4 w-full`}>
              Ôn {v.weakCards} thẻ yếu
            </Link>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">Lịch ôn 7 ngày tới</h2>
          <p className="mt-1 text-sm text-muted">Số thẻ đến hạn mỗi ngày (thẻ quá hạn tính vào hôm nay).</p>
          <ul className="mt-3 space-y-1.5">
            {v.forecast.map((f) => (
              <li key={f.day} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-2 text-sm">
                <span className="text-muted">{dayLabel(f.day, today)}</span>
                <span className="h-3" aria-hidden>
                  {f.count > 0 && <span className="block h-full rounded-r bg-accent" style={{ width: `${(f.count / maxForecast) * 100}%` }} />}
                </span>
                <span className="text-right tabular-nums">{f.count}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Trắc nghiệm theo chủ đề</h2>
          {v.quizWrong > 0 && (
            <Link href="/quiz/?mode=wrong" className={`${btn.base} ${btn.primary} px-3`}>
              Làm lại {v.quizWrong} câu sai
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-muted">Tỉ lệ đúng trên mọi lượt trả lời, chủ đề yếu nhất trước.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-1.5 font-normal">Chủ đề</th>
                <th className="py-1.5 text-right font-normal">Đã làm</th>
                <th className="py-1.5 text-right font-normal">Đúng</th>
                <th className="py-1.5">
                  <span className="sr-only">Làm</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {v.quiz.map((a) => (
                <tr key={a.topic} className="border-t border-border">
                  <td className="py-1.5 pr-2">{topicLabel(a.topic)}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {a.answered}/{a.total}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{a.attempts ? `${Math.round((a.right / a.attempts) * 100)}%` : '–'}</td>
                  <td className="py-1 pl-2 text-right">
                    <Link href={`/quiz/?topic=${a.topic}`} className="inline-flex min-h-10 items-center px-2 text-accent underline underline-offset-2" aria-label={`Làm trắc nghiệm ${topicLabel(a.topic)}`}>
                      Làm
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Mức thuộc theo chủ đề</h2>
          <p className="flex gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm bg-accent/35" aria-hidden /> đã học
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm bg-accent" aria-hidden /> đã thuộc (≥ 21 ngày)
            </span>
          </p>
        </div>
        <ul className="mt-3 grid gap-x-6 gap-y-3 md:grid-cols-2">
          {TOPICS.map((t) => {
            const s = v.stats[t.id] ?? { total: 0, learned: 0, mastered: 0, due: 0 }
            const learned = s.total ? (s.learned / s.total) * 100 : 0
            const mastered = s.total ? (s.mastered / s.total) * 100 : 0
            return (
              <li key={t.id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{t.label}</span>
                  <span className="tabular-nums text-muted">
                    {Math.round(mastered)}% · {s.mastered}/{s.total}
                  </span>
                </div>
                <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${t.label}: đã học ${s.learned}, đã thuộc ${s.mastered} trên ${s.total} câu`}>
                  <div className="absolute inset-y-0 left-0 bg-accent/35" style={{ width: `${learned}%` }} />
                  <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${mastered}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Đã học {v.learned}/{QUESTIONS.length} câu. Lịch sử phỏng vấn thử sẽ có ở giai đoạn 2.
        </p>
      </Card>
    </div>
  )
}
