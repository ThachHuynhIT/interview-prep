import { describe, expect, it } from 'vitest'
import { DATA_VERSION, emptyData, loadData, makeBackup, MAX_REVIEW_LOG, migrate, parseBackup, recordMcq, recordPractice, recordReview, toggleStar } from '../data'
import { review } from '../sm2'

const T = '2026-01-10'

function sample() {
  const card = review(undefined, 'good', T)
  return recordReview(emptyData(), 'js-closure-01', 'good', card, T)
}

describe('backup / restore', () => {
  it('round-trips data through a backup file', () => {
    const data = sample()
    const text = makeBackup(data, new Date('2026-01-10T08:00:00Z'))
    expect(JSON.parse(text)).toMatchObject({ app: 'interview-prep', exportedAt: '2026-01-10T08:00:00.000Z' })
    const r = parseBackup(text)
    expect(r).toEqual({ ok: true, value: data })
  })

  it('rejects text that is not JSON', () => {
    expect(parseBackup('not json')).toMatchObject({ ok: false })
  })

  it('rejects JSON from another app', () => {
    expect(parseBackup(JSON.stringify({ app: 'other', data: emptyData() }))).toMatchObject({ ok: false, error: expect.stringContaining('không phải file sao lưu') })
  })

  it('rejects a newer data version instead of dropping fields', () => {
    const r = parseBackup(JSON.stringify({ app: 'interview-prep', data: { ...emptyData(), version: DATA_VERSION + 1 } }))
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining('mới hơn') })
  })

  it('rejects a corrupt card or review entry', () => {
    const badCard = { ...sample(), cards: { x: { ease: 'high' } } }
    expect(parseBackup(makeBackup(badCard as never))).toMatchObject({ ok: false, error: expect.stringContaining('"x"') })
    const badReview = { ...sample(), reviews: [{ id: 'x', day: T, grade: 'perfect' }] }
    expect(parseBackup(makeBackup(badReview as never))).toMatchObject({ ok: false })
  })

  it('fills in missing settings with defaults and clamps newPerDay', () => {
    const noSettings: Partial<ReturnType<typeof emptyData>> = emptyData()
    delete noSettings.settings
    expect(migrate(noSettings)).toMatchObject({ ok: true, value: { settings: { newPerDay: 10 } } })
    expect(migrate({ ...emptyData(), settings: { newPerDay: 999 } })).toMatchObject({ ok: true, value: { settings: { newPerDay: 100 } } })
  })
})

describe('loadData', () => {
  it('starts empty when nothing is stored', () => {
    expect(loadData(null)).toEqual({ data: emptyData() })
  })
  it('falls back to empty data with an error when storage is corrupt', () => {
    const r = loadData('{oops')
    expect(r.data).toEqual(emptyData())
    expect(r.error).toBeTruthy()
  })
  it('loads valid stored data', () => {
    const data = sample()
    expect(loadData(JSON.stringify(data))).toEqual({ data })
  })
})

describe('recordReview', () => {
  it('does not mutate the previous data and caps the log', () => {
    const before = emptyData()
    before.reviews = Array.from({ length: MAX_REVIEW_LOG }, (_, i) => ({ id: `q${i}`, day: T, grade: 'good' as const }))
    const after = recordReview(before, 'new', 'easy', review(undefined, 'easy', T), T)
    expect(before.cards).toEqual({})
    expect(after.reviews).toHaveLength(MAX_REVIEW_LOG)
    expect(after.reviews.at(-1)).toEqual({ id: 'new', day: T, grade: 'easy' })
  })
})

describe('v2: starred and practice', () => {
  it('migrates v1 data by adding an empty starred list', () => {
    const v1 = { version: 1, cards: {}, reviews: [{ id: 'a', day: T, grade: 'good' }], settings: { newPerDay: 5 } }
    expect(migrate(v1)).toEqual({ ok: true, value: { version: 3, cards: {}, reviews: v1.reviews, starred: [], mcq: {}, mcqLog: [], settings: { newPerDay: 5 } } })
  })
  it('restores a v1 backup file', () => {
    const text = JSON.stringify({ app: 'interview-prep', data: { version: 1, cards: {}, reviews: [], settings: { newPerDay: 10 } } })
    expect(parseBackup(text)).toMatchObject({ ok: true, value: { version: 3, starred: [], mcq: {} } })
  })
  it('rejects an invalid starred list and de-duplicates a valid one', () => {
    expect(migrate({ ...emptyData(), starred: [1] })).toMatchObject({ ok: false })
    expect(migrate({ ...emptyData(), starred: ['a', 'a', 'b'] })).toMatchObject({ ok: true, value: { starred: ['a', 'b'] } })
  })
  it('toggleStar adds and removes', () => {
    const a = toggleStar(emptyData(), 'q1')
    expect(a.starred).toEqual(['q1'])
    expect(toggleStar(a, 'q1').starred).toEqual([])
  })
  it('recordPractice logs the answer without changing cards', () => {
    const before = sample()
    const after = recordPractice(before, 'js-closure-01', 'again', '2026-01-11')
    expect(after.cards).toBe(before.cards)
    expect(after.reviews.at(-1)).toEqual({ id: 'js-closure-01', day: '2026-01-11', grade: 'again', practice: true })
    expect(parseBackup(makeBackup(after))).toEqual({ ok: true, value: after })
  })
})

describe('v3: multiple-choice results', () => {
  it('migrates v2 data by adding empty quiz results', () => {
    const v2 = { version: 2, cards: {}, reviews: [], starred: ['a'], settings: { newPerDay: 10 } }
    expect(migrate(v2)).toMatchObject({ ok: true, value: { version: 3, starred: ['a'], mcq: {}, mcqLog: [] } })
  })
  it('recordMcq counts right and wrong and remembers the latest result', () => {
    let d = recordMcq(emptyData(), 'mcq-a', false, T)
    d = recordMcq(d, 'mcq-a', true, '2026-01-11')
    expect(d.mcq['mcq-a']).toEqual({ right: 1, wrong: 1, last: '2026-01-11', lastCorrect: true })
    expect(d.mcqLog).toEqual([{ id: 'mcq-a', day: T, correct: false }, { id: 'mcq-a', day: '2026-01-11', correct: true }])
    expect(parseBackup(makeBackup(d))).toEqual({ ok: true, value: d })
  })
  it('rejects corrupt quiz results', () => {
    expect(migrate({ ...emptyData(), mcq: { x: { right: 'a' } } })).toMatchObject({ ok: false })
    expect(migrate({ ...emptyData(), mcqLog: [{ id: 'x' }] })).toMatchObject({ ok: false })
  })
})
