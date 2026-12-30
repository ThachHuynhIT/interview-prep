// Multiple-choice questions, bundled at build time from content/mcq/*.json.
import mcqAccessibility from '../../content/mcq/accessibility.json'
import mcqBehavioral from '../../content/mcq/behavioral.json'
import mcqBrowserNetwork from '../../content/mcq/browser-network.json'
import mcqCss from '../../content/mcq/css.json'
import mcqHtml from '../../content/mcq/html.json'
import mcqJavascript from '../../content/mcq/javascript.json'
import mcqNextjs from '../../content/mcq/nextjs.json'
import mcqPerformance from '../../content/mcq/performance.json'
import mcqReact from '../../content/mcq/react.json'
import mcqRealtime from '../../content/mcq/realtime.json'
import mcqSecurity from '../../content/mcq/security.json'
import mcqStateManagement from '../../content/mcq/state-management.json'
import mcqSystemDesign from '../../content/mcq/system-design.json'
import mcqTesting from '../../content/mcq/testing.json'
import mcqThreejs from '../../content/mcq/threejs.json'
import mcqTooling from '../../content/mcq/tooling.json'
import mcqTypescript from '../../content/mcq/typescript.json'
import mcqWebApis from '../../content/mcq/web-apis.json'
import { TOPICS } from './topics'
import type { Mcq } from './types'

// Validated by `pnpm validate:content` and the content test, so the cast is safe.
const byTopic: Record<string, unknown[]> = {
  'javascript': mcqJavascript,
  'typescript': mcqTypescript,
  'html': mcqHtml,
  'web-apis': mcqWebApis,
  'react': mcqReact,
  'nextjs': mcqNextjs,
  'state-management': mcqStateManagement,
  'css': mcqCss,
  'browser-network': mcqBrowserNetwork,
  'performance': mcqPerformance,
  'testing': mcqTesting,
  'accessibility': mcqAccessibility,
  'security': mcqSecurity,
  'realtime': mcqRealtime,
  'tooling': mcqTooling,
  'system-design': mcqSystemDesign,
  'threejs': mcqThreejs,
  'behavioral': mcqBehavioral,
}

export const MCQS: readonly Mcq[] = TOPICS.flatMap((t) => (byTopic[t.id] ?? []) as Mcq[])

export const MCQ_BY_ID: ReadonlyMap<string, Mcq> = new Map(MCQS.map((q) => [q.id, q]))
