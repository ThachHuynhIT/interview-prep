// The persisted app data, its versioning and migrations, and backup/restore parsing.
// Everything here is pure so it can be unit tested without a browser.
import type { CardState, Grade } from './sm2'
import { GRADES } from './sm2'

export const DATA_VERSION = 3
export const BACKUP_APP_ID = 'interview-prep'

export interface ReviewLogEntry {
  /** Question id. */
  id: string
  day: string
  grade: Grade
  /** Practice-mode answer: counted in progress stats but did not change the SM-2 schedule. */
  practice?: true
}

/** Running result for one multiple-choice question. */
export interface McqStat {
  right: number
  wrong: number
  /** Day of the latest answer. */
  last: string
  /** Whether the latest answer was correct ("wrong" review mode uses this). */
  lastCorrect: boolean
}

export interface McqLogEntry {
  id: string
  day: string
  correct: boolean
}

export interface Settings {
  newPerDay: number
}

export interface AppData {
  version: typeof DATA_VERSION
  cards: Record<string, CardState>
  reviews: ReviewLogEntry[]
  /** Question ids the user starred for later review. */
  starred: string[]
  mcq: Record<string, McqStat>
  /** Every quiz answer, for activity and streaks (bounded like the review log). */
  mcqLog: McqLogEntry[]
  settings: Settings
}

/** Keep the review log bounded so localStorage never fills up. */
export const MAX_REVIEW_LOG = 5000

export function emptyData(): AppData {
  return { version: DATA_VERSION, cards: {}, reviews: [], starred: [], mcq: {}, mcqLog: [], settings: { newPerDay: 10 } }
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isNum = (v: unknown, min = -Infinity): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min

function checkCard(v: unknown): v is CardState {
  return (
    isObj(v) &&
    isNum(v.ease, 1.3) &&
    isNum(v.interval, 0) &&
    isNum(v.reps, 0) &&
    isNum(v.lapses, 0) &&
    isDay(v.due) &&
    isDay(v.last) &&
    isDay(v.introduced)
  )
}

function checkReview(v: unknown): v is ReviewLogEntry {
  return (
    isObj(v) &&
    typeof v.id === 'string' &&
    isDay(v.day) &&
    GRADES.includes(v.grade as Grade) &&
    (v.practice === undefined || v.practice === true)
  )
}

/**
 * Turn whatever was stored (or restored) into the current AppData shape.
 * Older versions are migrated step by step; newer versions are rejected so an
 * old copy of the app never silently drops fields it does not understand.
 */
export function migrate(input: unknown): Result<AppData> {
  if (!isObj(input)) return { ok: false, error: 'Dữ liệu không phải object JSON.' }
  let raw: Record<string, unknown> = input
  const version = raw.version
  if (typeof version !== 'number') return { ok: false, error: 'Thiếu trường "version".' }
  if (version > DATA_VERSION)
    return { ok: false, error: `Dữ liệu ở phiên bản ${version}, mới hơn app (phiên bản ${DATA_VERSION}). Hãy cập nhật app.` }

  if (version < 1 || !Number.isInteger(version)) return { ok: false, error: `Không hỗ trợ phiên bản dữ liệu ${version}.` }
  // v1 → v2: added `starred` and the optional `practice` flag on reviews.
  if (version === 1) raw = { ...raw, version: 2, starred: [] }
  // v2 → v3: added multiple-choice results.
  if (raw.version === 2) raw = { ...raw, version: 3, mcq: {}, mcqLog: [] }

  if (!isObj(raw.cards)) return { ok: false, error: '"cards" phải là object.' }
  const cards: Record<string, CardState> = {}
  for (const [id, c] of Object.entries(raw.cards)) {
    if (!checkCard(c)) return { ok: false, error: `Thẻ "${id}" có dữ liệu không hợp lệ.` }
    cards[id] = c
  }
  if (!Array.isArray(raw.reviews)) return { ok: false, error: '"reviews" phải là mảng.' }
  const bad = raw.reviews.findIndex((r) => !checkReview(r))
  if (bad !== -1) return { ok: false, error: `Lượt ôn thứ ${bad + 1} không hợp lệ.` }

  if (!Array.isArray(raw.starred) || raw.starred.some((x) => typeof x !== 'string'))
    return { ok: false, error: '"starred" phải là mảng id câu hỏi.' }
  const starred = [...new Set(raw.starred as string[])]

  if (!isObj(raw.mcq)) return { ok: false, error: '"mcq" phải là object.' }
  for (const [id, m] of Object.entries(raw.mcq)) {
    if (!(isObj(m) && isNum(m.right, 0) && isNum(m.wrong, 0) && isDay(m.last) && typeof m.lastCorrect === 'boolean'))
      return { ok: false, error: `Kết quả trắc nghiệm "${id}" không hợp lệ.` }
  }
  if (!Array.isArray(raw.mcqLog) || raw.mcqLog.some((e) => !(isObj(e) && typeof e.id === 'string' && isDay(e.day) && typeof e.correct === 'boolean')))
    return { ok: false, error: '"mcqLog" không hợp lệ.' }

  const s = isObj(raw.settings) ? raw.settings : {}
  const newPerDay = isNum(s.newPerDay, 0) ? Math.min(100, Math.round(s.newPerDay)) : emptyData().settings.newPerDay

  return {
    ok: true,
    value: {
      version: DATA_VERSION,
      cards,
      reviews: (raw.reviews as ReviewLogEntry[]).slice(-MAX_REVIEW_LOG),
      starred,
      mcq: raw.mcq as Record<string, McqStat>,
      mcqLog: (raw.mcqLog as McqLogEntry[]).slice(-MAX_REVIEW_LOG),
      settings: { newPerDay },
    },
  }
}

export interface BackupFile {
  app: typeof BACKUP_APP_ID
  exportedAt: string
  data: AppData
}

export function makeBackup(data: AppData, now: Date = new Date()): string {
  const file: BackupFile = { app: BACKUP_APP_ID, exportedAt: now.toISOString(), data }
  return JSON.stringify(file, null, 2)
}

/** Parse and validate a backup file's text. Nothing is written until this succeeds. */
export function parseBackup(text: string): Result<AppData> {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: 'File không phải JSON hợp lệ.' }
  }
  if (!isObj(parsed) || parsed.app !== BACKUP_APP_ID) return { ok: false, error: 'Đây không phải file sao lưu của Interview Prep.' }
  return migrate(parsed.data)
}

/** Load from the raw localStorage string. Corrupt data falls back to empty, with the error reported. */
export function loadData(stored: string | null): { data: AppData; error?: string } {
  if (stored === null) return { data: emptyData() }
  try {
    const r = migrate(JSON.parse(stored))
    return r.ok ? { data: r.value } : { data: emptyData(), error: r.error }
  } catch {
    return { data: emptyData(), error: 'Dữ liệu đã lưu bị hỏng (không đọc được JSON).' }
  }
}

/** Apply one flashcard review to the data, returning new data (immutable update). */
export function recordReview(data: AppData, id: string, grade: Grade, next: CardState, day: string): AppData {
  const reviews = [...data.reviews, { id, day, grade }]
  return { ...data, cards: { ...data.cards, [id]: next }, reviews: reviews.slice(-MAX_REVIEW_LOG) }
}

/** Log a practice-mode answer without touching the card's SM-2 schedule. */
export function recordPractice(data: AppData, id: string, grade: Grade, day: string): AppData {
  const reviews: ReviewLogEntry[] = [...data.reviews, { id, day, grade, practice: true }]
  return { ...data, reviews: reviews.slice(-MAX_REVIEW_LOG) }
}

export function toggleStar(data: AppData, id: string): AppData {
  const starred = data.starred.includes(id) ? data.starred.filter((x) => x !== id) : [...data.starred, id]
  return { ...data, starred }
}

/** Record one multiple-choice answer. */
export function recordMcq(data: AppData, id: string, correct: boolean, day: string): AppData {
  const prev = data.mcq[id] ?? { right: 0, wrong: 0, last: day, lastCorrect: correct }
  const stat: McqStat = { right: prev.right + (correct ? 1 : 0), wrong: prev.wrong + (correct ? 0 : 1), last: day, lastCorrect: correct }
  const mcqLog = [...data.mcqLog, { id, day, correct }].slice(-MAX_REVIEW_LOG)
  return { ...data, mcq: { ...data.mcq, [id]: stat }, mcqLog }
}
