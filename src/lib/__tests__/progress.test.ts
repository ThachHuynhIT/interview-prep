import { describe, expect, it } from 'vitest'
import type { ReviewLogEntry } from '../data'
import { activityByDay, dueForecast, streaks, weakCardIds, weakTopics } from '../progress'
import { review } from '../sm2'
import type { Question } from '../types'

const T = '2026-01-10'
const r = (id: string, day: string, grade: ReviewLogEntry['grade'] = 'good'): ReviewLogEntry => ({ id, day, grade })

describe('activityByDay', () => {
  it('fills every day of the window, oldest first', () => {
    const a = activityByDay([r('a', T), r('b', T), r('a', '2026-01-08'), r('x', '2025-01-01')], T, 3)
    expect(a).toEqual([
      { day: '2026-01-08', count: 1 },
      { day: '2026-01-09', count: 0 },
      { day: '2026-01-10', count: 2 },
    ])
  })
})

describe('streaks', () => {
  it('counts consecutive days ending today', () => {
    expect(streaks([r('a', '2026-01-08'), r('a', '2026-01-09'), r('a', T), r('b', T)], T)).toEqual({ current: 3, best: 3 })
  })
  it('keeps the streak alive until today is over', () => {
    expect(streaks([r('a', '2026-01-08'), r('a', '2026-01-09')], T).current).toBe(2)
  })
  it('resets after a missed day but remembers the best run', () => {
    const log = [r('a', '2026-01-01'), r('a', '2026-01-02'), r('a', '2026-01-03'), r('a', '2026-01-07')]
    expect(streaks(log, T)).toEqual({ current: 0, best: 3 })
  })
  it('is zero with no reviews', () => expect(streaks([], T)).toEqual({ current: 0, best: 0 }))
})

describe('weakTopics', () => {
  const qs = [
    { id: 'j1', topic: 'javascript' },
    { id: 'r1', topic: 'react' },
  ] as Question[]
  it('ranks by again/hard share and skips topics with too few answers', () => {
    const log = [
      ...Array.from({ length: 4 }, () => r('j1', T, 'again')),
      r('j1', T, 'good'),
      ...Array.from({ length: 4 }, () => r('r1', T, 'hard')),
      r('r1', T, 'easy'),
    ]
    expect(weakTopics(qs, log, T)).toEqual([
      { topic: 'javascript', answers: 5, difficulty: 0.8 },
      { topic: 'react', answers: 5, difficulty: 0.4 },
    ])
    expect(weakTopics(qs, log, T, { minAnswers: 6 })).toEqual([])
  })
  it('ignores answers outside the window', () => {
    const log = Array.from({ length: 5 }, () => r('j1', '2025-06-01', 'again'))
    expect(weakTopics(qs, log, T)).toEqual([])
  })
})

describe('dueForecast', () => {
  it('buckets cards by due day, overdue counts today, unknown ids ignored', () => {
    const base = review(undefined, 'good', '2026-01-01')
    const cards = { a: { ...base, due: '2026-01-05' }, b: { ...base, due: T }, c: { ...base, due: '2026-01-12' }, d: { ...base, due: '2026-02-01' }, gone: { ...base, due: T } }
    const f = dueForecast(cards, new Set(['a', 'b', 'c', 'd']), T, 3)
    expect(f.map((x) => x.count)).toEqual([2, 0, 1])
  })
})

describe('weakCardIds', () => {
  it('picks lapsed, low-ease or last-graded-hard cards, weakest first', () => {
    const ok = review(undefined, 'good', T)
    const cards = { ok, lapsed: { ...ok, lapses: 1, ease: 2.2 }, lowEase: { ...ok, ease: 1.5 } }
    const log = [r('practiced', T, 'again'), r('ok', T, 'good')]
    expect(weakCardIds(cards, log, ['ok', 'lapsed', 'lowEase', 'practiced', 'unseen'])).toEqual(['lowEase', 'lapsed', 'practiced'])
  })
})
