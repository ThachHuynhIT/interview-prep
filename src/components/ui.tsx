import type { ReactNode } from 'react'

/** Shared class strings. Buttons are at least 40px tall (44px for primary actions). */
export const btn = {
  base: 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
  primary: 'bg-accent text-accent-fg hover:brightness-110 min-h-11',
  secondary: 'border border-border bg-surface hover:bg-surface-2 text-text',
  ghost: 'text-text hover:bg-surface-2',
  danger: 'border border-danger/50 text-danger hover:bg-danger/10',
}

export const field =
  'min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-[16px] text-text placeholder:text-muted'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-border bg-surface p-4 sm:p-5 ${className}`}>{children}</div>
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-5">
      <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
      {sub && <p className="mt-1 text-muted">{sub}</p>}
    </header>
  )
}

const LEVEL_STYLE: Record<string, string> = {
  junior: 'bg-surface-2 text-muted',
  mid: 'bg-accent-soft text-accent',
  senior: 'bg-text text-bg',
}

export function LevelBadge({ level }: { level: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${LEVEL_STYLE[level] ?? ''}`}>{level}</span>
}

export function ReviewBadge() {
  return (
    <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-medium text-warn" title="Nội dung chưa được kiểm chứng kỹ">
      cần kiểm tra
    </span>
  )
}

/** Placeholder shown during static prerender, before localStorage data is available. */
export function Loading() {
  return (
    <div role="status" className="space-y-3" aria-live="polite">
      <span className="sr-only">Đang tải dữ liệu…</span>
      <div className="h-24 animate-pulse rounded-xl bg-surface-2" />
      <div className="h-40 animate-pulse rounded-xl bg-surface-2" />
    </div>
  )
}

export function CodeBlock({ code }: { code: string }) {
  return (
    <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-code p-3 font-mono text-[13px] leading-relaxed">
      <code>{code}</code>
    </pre>
  )
}
