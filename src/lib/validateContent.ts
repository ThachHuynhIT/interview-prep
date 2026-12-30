// Pure validation for content files. No runtime imports, so the Node script can load it
// with type stripping and the app and tests can share it.
import type { Question } from './types'

export const SOURCE_HOSTS = [
  'developer.mozilla.org',
  'react.dev',
  'nextjs.org',
  'web.dev',
  'www.typescriptlang.org',
  'threejs.org',
  'www.w3.org',
  'owasp.org',
  'cheatsheetseries.owasp.org',
  'testing-library.com',
  'vitest.dev',
  'playwright.dev',
  'developer.chrome.com',
  'html.spec.whatwg.org',
  'tc39.es',
] as const

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

export interface ContentIssue {
  file: string
  id?: string
  message: string
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === 'string')
}

/**
 * Validate one parsed content file. `topic` is the file name without `.json`.
 * Returns the issues; an empty array means the file is valid.
 */
export function validateFile(
  file: string,
  topic: string,
  data: unknown,
  validTopics: readonly string[],
  validLevels: readonly string[],
): ContentIssue[] {
  const issues: ContentIssue[] = []
  const push = (message: string, id?: string) => issues.push({ file, id, message })

  if (!validTopics.includes(topic)) push(`unknown topic file "${topic}"`)
  if (!Array.isArray(data)) {
    push('file must contain a JSON array of questions')
    return issues
  }

  data.forEach((raw, index) => {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      push(`item ${index} is not an object`)
      return
    }
    const q = raw as Record<string, unknown>
    const id = typeof q.id === 'string' ? q.id : `#${index}`
    const allowed = new Set(['id', 'topic', 'level', 'question', 'keyPoints', 'code', 'tags', 'sources', 'needsReview'])
    for (const key of Object.keys(q)) if (!allowed.has(key)) push(`unknown field "${key}"`, id)

    if (typeof q.id !== 'string' || !ID_RE.test(q.id)) push('id must be kebab-case (a-z, 0-9, -)', id)
    if (q.topic !== topic) push(`topic must be "${topic}" (matches the file name)`, id)
    if (typeof q.level !== 'string' || !validLevels.includes(q.level)) push(`level must be one of ${validLevels.join(', ')}`, id)
    if (typeof q.question !== 'string' || q.question.trim().length < 10) push('question must be a non-empty string', id)
    if (!isStringArray(q.keyPoints) || q.keyPoints.length < 2 || q.keyPoints.some((k) => !k.trim()))
      push('keyPoints must have at least 2 non-empty strings', id)
    if (q.code !== undefined && (typeof q.code !== 'string' || !q.code.trim())) push('code must be a non-empty string when present', id)
    if (!isStringArray(q.tags) || q.tags.length === 0 || q.tags.some((t) => !ID_RE.test(t)))
      push('tags must be a non-empty array of kebab-case strings', id)
    checkSources(q.sources, (m) => push(m, id))
    if (typeof q.needsReview !== 'boolean') push('needsReview must be true or false', id)
  })
  return issues
}

function checkSources(sources: unknown, push: (message: string) => void) {
  if (!isStringArray(sources)) {
    push('sources must be an array of URLs')
    return
  }
  for (const s of sources) {
    let url: URL
    try {
      url = new URL(s)
    } catch {
      push(`source is not a valid URL: ${s}`)
      continue
    }
    if (url.protocol !== 'https:') push(`source must use https: ${s}`)
    if (!(SOURCE_HOSTS as readonly string[]).includes(url.hostname)) push(`source host not allowed: ${url.hostname}`)
  }
}

/** Validate one parsed `content/mcq/<topic>.json` file. */
export function validateMcqFile(
  file: string,
  topic: string,
  data: unknown,
  validTopics: readonly string[],
  validLevels: readonly string[],
): ContentIssue[] {
  const issues: ContentIssue[] = []
  const push = (message: string, id?: string) => issues.push({ file, id, message })
  if (!validTopics.includes(topic)) push(`unknown topic file "${topic}"`)
  if (!Array.isArray(data)) {
    push('file must contain a JSON array of questions')
    return issues
  }
  data.forEach((raw, index) => {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      push(`item ${index} is not an object`)
      return
    }
    const q = raw as Record<string, unknown>
    const id = typeof q.id === 'string' ? q.id : `#${index}`
    const allowed = new Set(['id', 'topic', 'level', 'question', 'code', 'options', 'answer', 'explanation', 'sources', 'needsReview'])
    for (const key of Object.keys(q)) if (!allowed.has(key)) push(`unknown field "${key}"`, id)
    if (typeof q.id !== 'string' || !ID_RE.test(q.id) || !q.id.startsWith('mcq-')) push('id must be kebab-case and start with "mcq-"', id)
    if (q.topic !== topic) push(`topic must be "${topic}" (matches the file name)`, id)
    if (typeof q.level !== 'string' || !validLevels.includes(q.level)) push(`level must be one of ${validLevels.join(', ')}`, id)
    if (typeof q.question !== 'string' || q.question.trim().length < 10) push('question must be a non-empty string', id)
    if (q.code !== undefined && (typeof q.code !== 'string' || !q.code.trim())) push('code must be a non-empty string when present', id)
    if (!isStringArray(q.options) || q.options.length !== 4 || q.options.some((o) => !o.trim())) push('options must be exactly 4 non-empty strings', id)
    else if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 4) push('options must all be different', id)
    if (!Number.isInteger(q.answer) || (q.answer as number) < 0 || (q.answer as number) > 3) push('answer must be an integer 0–3', id)
    if (typeof q.explanation !== 'string' || q.explanation.trim().length < 20) push('explanation must explain the answer (20+ characters)', id)
    checkSources(q.sources, (m) => push(m, id))
    if (typeof q.needsReview !== 'boolean') push('needsReview must be true or false', id)
  })
  return issues
}

/** Cross-file check: ids must be unique across every file. */
export function findDuplicateIds(files: { file: string; data: unknown }[]): ContentIssue[] {
  const seen = new Map<string, string>()
  const issues: ContentIssue[] = []
  for (const { file, data } of files) {
    if (!Array.isArray(data)) continue
    for (const q of data as Partial<Question>[]) {
      if (typeof q?.id !== 'string') continue
      const first = seen.get(q.id)
      if (first) issues.push({ file, id: q.id, message: `duplicate id (also in ${first})` })
      else seen.set(q.id, file)
    }
  }
  return issues
}
