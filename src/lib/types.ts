import type { Level, TopicId } from './topics'

/** One question as stored in `content/<topic>.json`. */
export interface Question {
  /** Unique across all files, kebab-case, e.g. "js-closure-01". */
  id: string
  topic: TopicId
  level: Level
  /** The question, in English. */
  question: string
  /** What a good answer should cover, in English, one point per item. */
  keyPoints: string[]
  /** Optional short code example. */
  code?: string
  tags: string[]
  /** Reference links. Only allow-listed documentation sites (see validateContent). */
  sources: string[]
  /** True when the content has not been checked carefully enough to trust. */
  needsReview: boolean
}

/** One multiple-choice question as stored in `content/mcq/<topic>.json`. */
export interface Mcq {
  /** Unique across all content, kebab-case, starts with "mcq-". */
  id: string
  topic: TopicId
  level: Level
  /** The question, in English. */
  question: string
  /** Optional short code snippet the question refers to. */
  code?: string
  /** Exactly four options. The app shuffles them when showing the question. */
  options: string[]
  /** Index (0–3) of the correct option in `options`. */
  answer: number
  /** Why the answer is right and the others are wrong. */
  explanation: string
  sources: string[]
  needsReview: boolean
}
