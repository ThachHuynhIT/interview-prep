import type { McqStat } from './data'

export type QuizMode = 'random' | 'new' | 'wrong'

/** Fisher–Yates shuffle with an injectable random source (tests pass a fixed one). */
export function shuffle<T>(items: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Question ids for a quiz session. */
export function pickQuiz(
  ids: readonly string[],
  stats: Readonly<Record<string, McqStat>>,
  mode: QuizMode,
  size: number,
  rand: () => number = Math.random,
): string[] {
  const pool = mode === 'new' ? ids.filter((id) => !stats[id]) : mode === 'wrong' ? ids.filter((id) => stats[id] && !stats[id].lastCorrect) : ids
  return shuffle(pool, rand).slice(0, size)
}

export interface TopicAccuracy {
  topic: string
  answered: number
  total: number
  right: number
  attempts: number
}

/** Per-topic quiz accuracy, lowest accuracy first (topics never answered go last). */
export function quizAccuracy(questions: readonly { id: string; topic: string }[], stats: Readonly<Record<string, McqStat>>): TopicAccuracy[] {
  const acc = new Map<string, TopicAccuracy>()
  for (const q of questions) {
    const a = acc.get(q.topic) ?? { topic: q.topic, answered: 0, total: 0, right: 0, attempts: 0 }
    a.total++
    const s = stats[q.id]
    if (s) {
      a.answered++
      a.right += s.right
      a.attempts += s.right + s.wrong
    }
    acc.set(q.topic, a)
  }
  const rate = (a: TopicAccuracy) => (a.attempts ? a.right / a.attempts : 2)
  return [...acc.values()].sort((x, y) => rate(x) - rate(y))
}
