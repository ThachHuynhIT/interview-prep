import type { Question } from './types'

export interface QuestionFilter {
  text?: string
  topic?: string
  level?: string
  tag?: string
  needsReviewOnly?: boolean
}

/** Case-insensitive search over question, key points and tags, plus exact topic/level/tag filters. */
export function filterQuestions(questions: readonly Question[], f: QuestionFilter): Question[] {
  const words = (f.text ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  return questions.filter((q) => {
    if (f.topic && q.topic !== f.topic) return false
    if (f.level && q.level !== f.level) return false
    if (f.tag && !q.tags.includes(f.tag)) return false
    if (f.needsReviewOnly && !q.needsReview) return false
    if (!words.length) return true
    const hay = `${q.question}\n${q.keyPoints.join('\n')}\n${q.tags.join(' ')}\n${q.code ?? ''}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}
