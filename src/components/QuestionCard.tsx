import { topicLabel } from '@/lib/topics'
import type { Question } from '@/lib/types'
import { CodeBlock, LevelBadge, ReviewBadge } from './ui'

export function KeyPoints({ q }: { q: Question }) {
  return (
    <>
      <ul className="list-disc space-y-1.5 pl-5 marker:text-accent">
        {q.keyPoints.map((k, i) => (
          <li key={i}>{k}</li>
        ))}
      </ul>
      {q.code && <CodeBlock code={q.code} />}
    </>
  )
}

function sourceLabel(url: string): string {
  const u = new URL(url)
  const last = u.pathname.replace(/\/$/, '').split('/').pop()
  return `${u.hostname.replace(/^www\./, '')}${last ? ` · ${last}` : ''}`
}

export function Sources({ q }: { q: Question }) {
  if (!q.sources.length) return null
  return (
    <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
      <span className="text-muted">Nguồn:</span>
      {q.sources.map((s) => (
        <a key={s} href={s} target="_blank" rel="noopener noreferrer" className="break-all text-accent underline underline-offset-2 hover:no-underline">
          {sourceLabel(s)}
        </a>
      ))}
    </p>
  )
}

export function QuestionMeta({ q }: { q: Question }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <span>{topicLabel(q.topic)}</span>
      <LevelBadge level={q.level} />
      {q.needsReview && <ReviewBadge />}
    </div>
  )
}

/** A question in the bank: the key points are hidden until opened, so it can be used for self-testing. */
export function QuestionCard({ q, onTag }: { q: Question; onTag?: (tag: string) => void }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <QuestionMeta q={q} />
      <h2 className="mt-2 text-[17px] font-medium leading-snug">{q.question}</h2>
      <details className="group mt-3">
        <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-1 text-[15px] font-medium text-accent [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="transition-transform group-open:rotate-90">▸</span>
          Ý chính cần nói
        </summary>
        <div className="mt-2">
          <KeyPoints q={q} />
          <Sources q={q} />
        </div>
      </details>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tag">
        {q.tags.map((t) => (
          <li key={t}>
            {onTag ? (
              <button type="button" onClick={() => onTag(t)} className="min-h-8 rounded-full bg-surface-2 px-2.5 text-xs text-muted hover:text-text" aria-label={`Lọc theo tag ${t}`}>
                #{t}
              </button>
            ) : (
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs text-muted">#{t}</span>
            )}
          </li>
        ))}
      </ul>
    </article>
  )
}
