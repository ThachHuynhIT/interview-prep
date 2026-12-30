'use client'
import { useState } from 'react'
import type { DayCount } from '@/lib/progress'

function short(day: string) {
  const [, m, d] = day.split('-')
  return `${d}/${m}`
}

/**
 * Single-series column chart of answers per day. Bars are capped at 24px with a 4px
 * rounded top on a hairline baseline; hovering or tapping a day shows its value, and
 * the same numbers are available as a table for screen readers.
 */
export function ActivityChart({ data }: { data: DayCount[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...data.map((d) => d.count))
  const peak = data.reduce((best, d, i) => (d.count > data[best].count ? i : best), 0)
  const shown = active ?? null
  return (
    <figure>
      <figcaption className="mb-2 flex min-h-6 items-baseline justify-between gap-2 text-sm text-muted" aria-live="polite">
        {shown !== null ? (
          <span>
            <strong className="text-text">{short(data[shown].day)}</strong>: {data[shown].count} lượt
          </span>
        ) : (
          <span>Lượt trả lời mỗi ngày, 30 ngày gần nhất</span>
        )}
        {data[peak].count > 0 && <span className="shrink-0">cao nhất {data[peak].count}</span>}
      </figcaption>
      <div className="flex h-32 items-end border-b border-border" onPointerLeave={() => setActive(null)} aria-hidden>
        {data.map((d, i) => (
          <div
            key={d.day}
            className="flex h-full flex-1 cursor-default items-end justify-center px-px"
            onPointerEnter={() => setActive(i)}
            onPointerDown={() => setActive(i)}
          >
            <div
              className={`w-full max-w-6 rounded-t ${d.count ? (active === i ? 'bg-text' : 'bg-accent') : ''}`}
              style={{ height: d.count ? `${Math.max(4, (d.count / max) * 100)}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted" aria-hidden>
        <span>{short(data[0].day)}</span>
        <span>Hôm nay</span>
      </div>
      <details className="mt-2 text-sm">
        <summary className="inline-flex min-h-10 cursor-pointer items-center text-accent">Xem dạng bảng</summary>
        <table className="mt-2 w-full max-w-xs text-left">
          <thead>
            <tr className="text-muted">
              <th className="py-1 font-normal">Ngày</th>
              <th className="py-1 text-right font-normal">Lượt</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((d) => d.count > 0)
              .map((d) => (
                <tr key={d.day} className="border-t border-border">
                  <td className="py-1">{short(d.day)}</td>
                  <td className="py-1 text-right tabular-nums">{d.count}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
