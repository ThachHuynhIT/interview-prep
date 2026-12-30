import type { AppData } from './data'
import { isDue, isMastered } from './sm2'
import type { Question } from './types'

export interface TopicStat {
  total: number
  learned: number
  mastered: number
  due: number
}

/** Per-topic counts for the dashboard. */
export function topicStats(questions: readonly Question[], data: AppData, today: string): Record<string, TopicStat> {
  const out: Record<string, TopicStat> = {}
  for (const q of questions) {
    const s = (out[q.topic] ??= { total: 0, learned: 0, mastered: 0, due: 0 })
    const c = data.cards[q.id]
    s.total++
    if (c) s.learned++
    if (isMastered(c)) s.mastered++
    if (isDue(c, today)) s.due++
  }
  return out
}
