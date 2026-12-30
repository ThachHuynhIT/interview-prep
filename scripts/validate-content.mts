// Usage: pnpm validate:content
// Checks every content/*.json file against the question schema and for duplicate ids.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { findDuplicateIds, validateFile, validateMcqFile, type ContentIssue } from '../src/lib/validateContent.ts'

// Kept in sync with src/lib/topics.ts by src/lib/__tests__/content.test.ts.
const TOPICS = ['javascript', 'typescript', 'react', 'nextjs', 'css', 'browser-network', 'performance', 'testing', 'accessibility', 'security', 'realtime', 'html', 'web-apis', 'state-management', 'tooling', 'system-design', 'threejs', 'behavioral']
const LEVELS = ['junior', 'mid', 'senior']

const dir = join(import.meta.dirname, '..', 'content')
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
const issues: ContentIssue[] = []
const parsed: { file: string; data: unknown }[] = []
let total = 0
let review = 0

for (const file of files) {
  let data: unknown
  try {
    data = JSON.parse(readFileSync(join(dir, file), 'utf8'))
  } catch (e) {
    issues.push({ file, message: `invalid JSON: ${(e as Error).message}` })
    continue
  }
  parsed.push({ file, data })
  issues.push(...validateFile(file, file.replace(/\.json$/, ''), data, TOPICS, LEVELS))
  if (Array.isArray(data)) {
    total += data.length
    review += data.filter((q: { needsReview?: boolean }) => q?.needsReview).length
    console.log(`${file.padEnd(24)} ${String(data.length).padStart(3)} questions`)
  }
}
// Multiple-choice questions: content/mcq/<topic>.json (optional per topic).
const mcqDir = join(dir, 'mcq')
const mcqFiles = existsSync(mcqDir) ? readdirSync(mcqDir).filter((f) => f.endsWith('.json')).sort() : []
let mcqTotal = 0
for (const file of mcqFiles) {
  let data: unknown
  try {
    data = JSON.parse(readFileSync(join(mcqDir, file), 'utf8'))
  } catch (e) {
    issues.push({ file: `mcq/${file}`, message: `invalid JSON: ${(e as Error).message}` })
    continue
  }
  parsed.push({ file: `mcq/${file}`, data })
  issues.push(...validateMcqFile(`mcq/${file}`, file.replace(/\.json$/, ''), data, TOPICS, LEVELS))
  if (Array.isArray(data)) {
    mcqTotal += data.length
    review += data.filter((q: { needsReview?: boolean }) => q?.needsReview).length
  }
}
if (mcqFiles.length) console.log(`mcq/: ${mcqTotal} multiple-choice questions in ${mcqFiles.length} files`)
issues.push(...findDuplicateIds(parsed))
for (const t of TOPICS) if (!files.includes(`${t}.json`)) console.warn(`warning: content/${t}.json is missing`)

console.log(`\n${total} questions in ${files.length} files, ${review} marked needsReview`)
if (issues.length) {
  for (const i of issues) console.error(`✗ ${i.file}${i.id ? ` [${i.id}]` : ''}: ${i.message}`)
  console.error(`\n${issues.length} problem(s) found`)
  process.exit(1)
}
console.log('✓ content is valid')
