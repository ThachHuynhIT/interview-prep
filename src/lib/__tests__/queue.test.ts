import { describe, expect, it } from 'vitest'
import { buildQueue } from '../queue'
import { review } from '../sm2'

const T = '2026-01-10'

describe('buildQueue', () => {
  it('returns due cards oldest first and new cards up to the daily limit', () => {
    const cards = {
      a: { ...review(undefined, 'good', '2026-01-01'), due: '2026-01-09' },
      b: { ...review(undefined, 'good', '2026-01-01'), due: '2026-01-05' },
      c: { ...review(undefined, 'good', '2026-01-01'), due: '2026-01-20' },
    }
    const q = buildQueue({ ids: ['a', 'b', 'c', 'd', 'e', 'f'], cards, today: T, newPerDay: 2 })
    expect(q.due).toEqual(['b', 'a'])
    expect(q.fresh).toEqual(['d', 'e'])
  })

  it('counts cards introduced today against the new-card limit', () => {
    const cards = { a: review(undefined, 'again', T), b: review(undefined, 'good', T) }
    const q = buildQueue({ ids: ['a', 'b', 'c', 'd', 'e'], cards, today: T, newPerDay: 3 })
    expect(q.introducedToday).toBe(2)
    expect(q.fresh).toEqual(['c'])
  })

  it('only considers the filtered ids', () => {
    const cards = { a: { ...review(undefined, 'good', '2026-01-01'), due: T } }
    expect(buildQueue({ ids: ['x'], cards, today: T, newPerDay: 0 })).toEqual({ due: [], fresh: [], introducedToday: 0 })
  })
})
