import { describe, expect, it } from 'vitest'
import type { McqStat } from '../data'
import { pickQuiz, quizAccuracy, shuffle } from '../quiz'

const T = '2026-01-10'
const stat = (right: number, wrong: number, lastCorrect: boolean): McqStat => ({ right, wrong, last: T, lastCorrect })
/** Deterministic random source. */
function seq(...values: number[]) {
  let i = 0
  return () => values[i++ % values.length]
}

describe('shuffle', () => {
  it('keeps every item and does not mutate the input', () => {
    const input = [1, 2, 3, 4, 5]
    const out = shuffle(input, seq(0.1, 0.9, 0.5, 0.3))
    expect(out.sort()).toEqual([1, 2, 3, 4, 5])
    expect(input).toEqual([1, 2, 3, 4, 5])
  })
})

describe('pickQuiz', () => {
  const ids = ['a', 'b', 'c', 'd']
  const stats = { a: stat(1, 0, true), b: stat(0, 2, false), c: stat(2, 1, false) }
  it('random mode samples from every id up to the size', () => {
    expect(pickQuiz(ids, stats, 'random', 2)).toHaveLength(2)
    expect(pickQuiz(ids, stats, 'random', 10).sort()).toEqual(ids)
  })
  it('new mode only picks unanswered questions', () => {
    expect(pickQuiz(ids, stats, 'new', 10)).toEqual(['d'])
  })
  it('wrong mode picks questions whose latest answer was wrong', () => {
    expect(pickQuiz(ids, stats, 'wrong', 10).sort()).toEqual(['b', 'c'])
  })
})

describe('quizAccuracy', () => {
  it('sorts topics by accuracy, unanswered topics last', () => {
    const qs = [
      { id: 'a', topic: 'react' },
      { id: 'b', topic: 'css' },
      { id: 'c', topic: 'css' },
      { id: 'd', topic: 'html' },
    ]
    const r = quizAccuracy(qs, { a: stat(3, 1, true), b: stat(1, 1, false) })
    expect(r.map((x) => x.topic)).toEqual(['css', 'react', 'html'])
    expect(r[0]).toEqual({ topic: 'css', answered: 1, total: 2, right: 1, attempts: 2 })
  })
})
