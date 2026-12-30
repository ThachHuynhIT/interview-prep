import type { CardState } from './sm2'
import { isDue } from './sm2'

export interface QueueInput {
  /** Candidate card ids, already filtered by topic/level, in content order. */
  ids: readonly string[]
  cards: Readonly<Record<string, CardState>>
  today: string
  newPerDay: number
}

export interface Queue {
  due: string[]
  fresh: string[]
  /** New cards already started today (counts against newPerDay). */
  introducedToday: number
}

/** Today's study queue: every due card (oldest first) plus new cards up to the daily limit. */
export function buildQueue({ ids, cards, today, newPerDay }: QueueInput): Queue {
  const due = ids.filter((id) => isDue(cards[id], today)).sort((a, b) => cards[a].due.localeCompare(cards[b].due))
  const introducedToday = Object.values(cards).filter((c) => c.introduced === today).length
  const room = Math.max(0, newPerDay - introducedToday)
  const fresh = ids.filter((id) => !cards[id]).slice(0, room)
  return { due, fresh, introducedToday }
}
