import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LEVELS, TOPIC_IDS } from '../topics'
import { findDuplicateIds, validateFile } from '../validateContent'

const dir = join(__dirname, '..', '..', '..', 'content')
const files = readdirSync(dir).filter((f) => f.endsWith('.json'))

describe('content/*.json', () => {
  it('has one file per topic', () => {
    expect(files.map((f) => f.replace('.json', '')).sort()).toEqual([...TOPIC_IDS].sort())
  })

  it('every file matches the schema and ids are unique', () => {
    const parsed = files.map((file) => ({ file, data: JSON.parse(readFileSync(join(dir, file), 'utf8')) as unknown }))
    const issues = [
      ...parsed.flatMap(({ file, data }) => validateFile(file, file.replace('.json', ''), data, TOPIC_IDS, LEVELS)),
      ...findDuplicateIds(parsed),
    ]
    expect(issues).toEqual([])
  })

  it('the Node validation script uses the same topic list', () => {
    const script = readFileSync(join(__dirname, '..', '..', '..', 'scripts', 'validate-content.mts'), 'utf8')
    for (const t of TOPIC_IDS) expect(script).toContain(`'${t}'`)
  })
})

describe('validateFile', () => {
  const ok = { id: 'js-a-01', topic: 'javascript', level: 'mid', question: 'What is a closure?', keyPoints: ['a', 'b'], tags: ['closure'], sources: [], needsReview: false }
  const check = (item: object) => validateFile('javascript.json', 'javascript', [item], TOPIC_IDS, LEVELS).map((i) => i.message)

  it('accepts a valid question', () => {
    expect(check(ok)).toEqual([])
  })
  it('rejects bad fields', () => {
    expect(check({ ...ok, id: 'Bad Id' })).toEqual([expect.stringContaining('kebab-case')])
    expect(check({ ...ok, topic: 'react' })).toEqual([expect.stringContaining('topic must be')])
    expect(check({ ...ok, level: 'expert' })).toEqual([expect.stringContaining('level')])
    expect(check({ ...ok, keyPoints: ['only one'] })).toEqual([expect.stringContaining('keyPoints')])
    expect(check({ ...ok, extra: 1 })).toEqual([expect.stringContaining('unknown field')])
    expect(check({ ...ok, needsReview: 'no' })).toEqual([expect.stringContaining('needsReview')])
  })
  it('only allows https sources on allow-listed hosts', () => {
    expect(check({ ...ok, sources: ['https://example.com/x'] })).toEqual([expect.stringContaining('not allowed')])
    expect(check({ ...ok, sources: ['http://developer.mozilla.org/x'] })).toEqual([expect.stringContaining('https')])
    expect(check({ ...ok, sources: ['https://react.dev/reference/react/useMemo'] })).toEqual([])
  })
  it('finds duplicate ids across files', () => {
    expect(findDuplicateIds([{ file: 'a.json', data: [ok] }, { file: 'b.json', data: [ok] }])).toHaveLength(1)
  })
})
