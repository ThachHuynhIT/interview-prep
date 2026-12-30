import { describe, expect, it } from 'vitest'
import { filterQuestions } from '../filter'
import type { Question } from '../types'

const q = (over: Partial<Question>): Question => ({
  id: 'x', topic: 'javascript', level: 'mid', question: 'What is a closure?', keyPoints: ['a function plus its lexical scope', 'b'],
  tags: ['closure'], sources: [], needsReview: false, ...over,
})
const list = [
  q({ id: 'a' }),
  q({ id: 'b', topic: 'react', level: 'senior', question: 'How does reconciliation work?', tags: ['keys'], needsReview: true }),
  q({ id: 'c', level: 'junior', question: 'Explain the event loop', keyPoints: ['microtask queue', 'macrotask'], tags: ['event-loop'] }),
]
const ids = (r: Question[]) => r.map((x) => x.id)

describe('filterQuestions', () => {
  it('returns everything with an empty filter', () => expect(ids(filterQuestions(list, {}))).toEqual(['a', 'b', 'c']))
  it('searches question, key points and tags, all words must match', () => {
    expect(ids(filterQuestions(list, { text: 'MICROTASK' }))).toEqual(['c'])
    expect(ids(filterQuestions(list, { text: 'lexical closure' }))).toEqual(['a'])
    expect(ids(filterQuestions(list, { text: 'lexical loop' }))).toEqual([])
  })
  it('filters by topic, level, tag and needsReview', () => {
    expect(ids(filterQuestions(list, { topic: 'react' }))).toEqual(['b'])
    expect(ids(filterQuestions(list, { level: 'junior' }))).toEqual(['c'])
    expect(ids(filterQuestions(list, { tag: 'closure' }))).toEqual(['a'])
    expect(ids(filterQuestions(list, { needsReviewOnly: true }))).toEqual(['b'])
  })
})
