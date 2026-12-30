import { describe, expect, it } from 'vitest'
import { DATA_VERSION, emptyData, loadData, makeBackup, MAX_REVIEW_LOG, migrate, parseBackup, recordReview } from '../data'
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
