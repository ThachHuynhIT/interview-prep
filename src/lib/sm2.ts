import { addDays } from './dates'

export type Grade = 'again' | 'hard' | 'good' | 'easy'
export const GRADES: readonly Grade[] = ['again', 'hard', 'good', 'easy']

/** Scheduling state for one card. Cards that were never reviewed have no state. */
export interface CardState {
  /** Ease factor, starts at 2.5, never below 1.3. */
  ease: number
  /** Days until the next review. */
  interval: number
  /** Successful reviews in a row. Reset to 0 by "again". */
  reps: number
  /** Times the card was forgotten after being learned. */
  lapses: number
  /** Next review day, "YYYY-MM-DD". */
  due: string
  /** Day of the most recent review. */
  last: string
  /** Day the card was first reviewed. Used for the new-cards-per-day limit. */
  introduced: string
}

/** SM-2 quality score (0–5) for each button. */
export const QUALITY: Record<Grade, number> = { again: 1, hard: 3, good: 4, easy: 5 }

export const MIN_EASE = 1.3
export const START_EASE = 2.5
/** A card counts as "mastered" once its interval reaches three weeks. */
export const MASTERED_INTERVAL = 21

/**
 * Classic SM-2 (SuperMemo 2, Wozniak 1990):
 * - quality < 3: the card is relearned, reps = 0, interval = 1 day.
 * - otherwise interval goes 1 day, 6 days, then previous interval × ease.
 * - ease += 0.1 − (5 − q) × (0.08 + (5 − q) × 0.02), floored at 1.3.
 */
export function review(prev: CardState | undefined, grade: Grade, today: string): CardState {
  const q = QUALITY[grade]
  const ease0 = prev?.ease ?? START_EASE
  const reps0 = prev?.reps ?? 0
  const interval0 = prev?.interval ?? 0
  const ease = Math.max(MIN_EASE, round2(ease0 + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))))

  let reps: number
  let interval: number
  let lapses = prev?.lapses ?? 0
  if (q < 3) {
    if (reps0 > 0) lapses += 1
    reps = 0
    interval = 1
  } else {
    reps = reps0 + 1
    interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.max(1, Math.round(interval0 * ease))
  }
  return { ease, interval, reps, lapses, due: addDays(today, interval), last: today, introduced: prev?.introduced ?? today }
}

/** What each button would schedule, for showing "1d / 6d / 15d" hints under the buttons. */
export function previewIntervals(prev: CardState | undefined, today: string): Record<Grade, number> {
  return Object.fromEntries(GRADES.map((g) => [g, review(prev, g, today).interval])) as Record<Grade, number>
}

export function isDue(state: CardState | undefined, today: string): boolean {
  return !!state && state.due <= today
}

export function isMastered(state: CardState | undefined): boolean {
  return !!state && state.interval >= MASTERED_INTERVAL
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}
