// All questions, bundled at build time from content/*.json.
import accessibility from '../../content/accessibility.json'
import behavioral from '../../content/behavioral.json'
import browserNetwork from '../../content/browser-network.json'
import css from '../../content/css.json'
import html from '../../content/html.json'
import javascript from '../../content/javascript.json'
import nextjs from '../../content/nextjs.json'
import performance from '../../content/performance.json'
import react from '../../content/react.json'
import realtime from '../../content/realtime.json'
import security from '../../content/security.json'
import stateManagement from '../../content/state-management.json'
import systemDesign from '../../content/system-design.json'
import testing from '../../content/testing.json'
import threejs from '../../content/threejs.json'
import tooling from '../../content/tooling.json'
import typescript from '../../content/typescript.json'
import webApis from '../../content/web-apis.json'
import { TOPICS } from './topics'
import type { Question } from './types'

// The JSON is validated by `pnpm validate:content` and the content test, so the cast is safe.
const byTopic: Record<string, unknown[]> = {
  javascript,
  typescript,
  html,
  'web-apis': webApis,
  react,
  nextjs,
  'state-management': stateManagement,
  css,
  'browser-network': browserNetwork,
  performance,
  testing,
  accessibility,
  security,
  realtime,
  tooling,
  'system-design': systemDesign,
  threejs,
  behavioral,
}

export const QUESTIONS: readonly Question[] = TOPICS.flatMap((t) => (byTopic[t.id] ?? []) as Question[])

export const QUESTION_BY_ID: ReadonlyMap<string, Question> = new Map(QUESTIONS.map((q) => [q.id, q]))

export const ALL_TAGS: readonly string[] = [...new Set(QUESTIONS.flatMap((q) => q.tags))].sort()
