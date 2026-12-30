import { describe, expect, it } from 'vitest'
import { addDays, dayString, daysBetween } from '../dates'
import { isDue, isMastered, MIN_EASE, previewIntervals, review, START_EASE } from '../sm2'

const T = '2026-01-10'

describe('dates', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('counts days between', () => {
    expect(daysBetween('2026-01-01', '2026-01-08')).toBe(7)
    expect(daysBetween('2026-01-08', '2026-01-01')).toBe(-7)
  })
  it('formats the local day', () => {
    expect(dayString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('SM-2 review', () => {
  it('first good review: 1 day, second: 6 days, then interval × ease', () => {
    const a = review(undefined, 'good', T)
    expect(a).toMatchObject({ reps: 1, interval: 1, due: '2026-01-11', ease: START_EASE, introduced: T, last: T })
    const b = review(a, 'good', '2026-01-11')
    expect(b).toMatchObject({ reps: 2, interval: 6, due: '2026-01-17' })
    const c = review(b, 'good', '2026-01-17')
    expect(c.interval).toBe(15) // round(6 × 2.5)
    expect(c.introduced).toBe(T)
  })

  it('updates ease with the SM-2 formula', () => {
    expect(review(undefined, 'easy', T).ease).toBe(2.6) // +0.1
    expect(review(undefined, 'good', T).ease).toBe(2.5) // +0
    expect(review(undefined, 'hard', T).ease).toBe(2.36) // −0.14
    expect(review(undefined, 'again', T).ease).toBe(1.96) // −0.54
  })

  it('never lets ease drop below 1.3', () => {
    let s = review(undefined, 'again', T)
    for (let i = 0; i < 10; i++) s = review(s, 'again', T)
    expect(s.ease).toBe(MIN_EASE)
  })

  it('"again" resets reps and counts a lapse only for a learned card', () => {
    const fresh = review(undefined, 'again', T)
    expect(fresh).toMatchObject({ reps: 0, interval: 1, lapses: 0 })
    const learned = review(review(undefined, 'good', T), 'good', '2026-01-11')
    const forgot = review(learned, 'again', '2026-01-17')
    expect(forgot).toMatchObject({ reps: 0, interval: 1, lapses: 1, due: '2026-01-18' })
  })

  it('previews the interval for each button', () => {
    const b = review(review(undefined, 'good', T), 'good', '2026-01-11')
    expect(previewIntervals(b, '2026-01-17')).toEqual({ again: 1, hard: 14, good: 15, easy: 16 })
  })

  it('isDue / isMastered', () => {
    const s = review(undefined, 'good', T)
    expect(isDue(undefined, T)).toBe(false)
    expect(isDue(s, T)).toBe(false)
    expect(isDue(s, '2026-01-11')).toBe(true)
    expect(isMastered(s)).toBe(false)
    expect(isMastered({ ...s, interval: 21 })).toBe(true)
  })
})
