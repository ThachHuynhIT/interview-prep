// Pure progress statistics for the Progress page. All take `today` so they are testable.
import type { ReviewLogEntry } from './data'
import { addDays, daysBetween } from './dates'
import type { CardState } from './sm2'
import type { Question } from './types'

export interface DayCount {
  day: string
  count: number
}

/** Answers per day (scheduled + practice) for the last `days` days, oldest first, ending today. */
export function activityByDay(reviews: readonly { day: string }[], today: string, days = 30): DayCount[] {
  const counts = new Map<string, number>()
  for (const r of reviews) counts.set(r.day, (counts.get(r.day) ?? 0) + 1)
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(today, i - days + 1)
    return { day, count: counts.get(day) ?? 0 }
  })
}

/**
 * Study streaks in days. The current streak is still alive if the last study day was
 * yesterday (today is not over yet); it is 0 once a full day has been missed.
 */
export function streaks(reviews: readonly { day: string }[], today: string): { current: number; best: number } {
  const days = [...new Set(reviews.map((r) => r.day))].filter((d) => d <= today).sort()
  let best = 0
  let run = 0
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && daysBetween(days[i - 1], days[i]) === 1 ? run + 1 : 1
    best = Math.max(best, run)
  }
  const last = days.at(-1)
  const current = last && daysBetween(last, today) <= 1 ? run : 0
  return { current, best }
}

export interface WeakTopic {
  topic: string
  answers: number
  /** Share of answers graded "again" (1) or "hard" (0.5), 0–1. */
  difficulty: number
}

/**
 * Topics ranked hardest first, from answers in the last `windowDays`.
 * Topics with fewer than `minAnswers` answers are left out, since a couple of answers says little.
 */
export function weakTopics(
  questions: readonly Question[],
  reviews: readonly ReviewLogEntry[],
  today: string,
  { minAnswers = 5, windowDays = 60 } = {},
): WeakTopic[] {
  const topicOf = new Map(questions.map((q) => [q.id, q.topic]))
  const since = addDays(today, -windowDays + 1)
  const acc = new Map<string, { n: number; bad: number }>()
  for (const r of reviews) {
    if (r.day < since || r.day > today) continue
    const topic = topicOf.get(r.id)
    if (!topic) continue
    const a = acc.get(topic) ?? { n: 0, bad: 0 }
    a.n++
    a.bad += r.grade === 'again' ? 1 : r.grade === 'hard' ? 0.5 : 0
    acc.set(topic, a)
  }
  return [...acc]
    .filter(([, a]) => a.n >= minAnswers)
    .map(([topic, a]) => ({ topic, answers: a.n, difficulty: Math.round((a.bad / a.n) * 100) / 100 }))
    .sort((x, y) => y.difficulty - x.difficulty || y.answers - x.answers)
}

/** Cards due on each of the next `days` days. Overdue cards count towards today. */
export function dueForecast(cards: Readonly<Record<string, CardState>>, ids: ReadonlySet<string>, today: string, days = 7): DayCount[] {
  const out = Array.from({ length: days }, (_, i) => ({ day: addDays(today, i), count: 0 }))
  for (const [id, c] of Object.entries(cards)) {
    if (!ids.has(id)) continue
    const offset = Math.max(0, daysBetween(today, c.due))
    if (offset < days) out[offset].count++
  }
  return out
}

/**
 * "Weak" cards for focused review: forgotten at least once, low ease, or the latest
 * answer (scheduled or practice) was "again"/"hard". Weakest (lowest ease) first.
 */
export function weakCardIds(cards: Readonly<Record<string, CardState>>, reviews: readonly ReviewLogEntry[], ids: readonly string[]): string[] {
  const lastGrade = new Map<string, string>()
  for (const r of reviews) lastGrade.set(r.id, r.grade)
  return ids
    .filter((id) => {
      const c = cards[id]
      const g = lastGrade.get(id)
      return (c && (c.lapses > 0 || c.ease < 2.3)) || g === 'again' || g === 'hard'
    })
    .sort((a, b) => (cards[a]?.ease ?? 2.5) - (cards[b]?.ease ?? 2.5))
}
