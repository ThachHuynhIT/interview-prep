'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { CardsIcon, ChartIcon, GearIcon, HomeIcon, ListIcon, QuizIcon } from './icons'
import { ThemeToggle } from './ThemeToggle'

const NAV = [
  { href: '/', label: 'Tổng quan', Icon: HomeIcon },
  { href: '/questions/', label: 'Câu hỏi', Icon: ListIcon },
  { href: '/flashcards/', label: 'Flashcard', Icon: CardsIcon },
  { href: '/quiz/', label: 'Trắc nghiệm', Icon: QuizIcon },
  { href: '/progress/', label: 'Tiến độ', Icon: ChartIcon },
  { href: '/settings/', label: 'Cài đặt', Icon: GearIcon },
]
/** The bottom bar has room for five items; Settings moves to a header button on mobile. */
const MOBILE_NAV = NAV.filter((n) => n.href !== '/settings/')

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href.replace(/\/$/, ''))
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
        Bỏ qua tới nội dung
      </a>
      <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-2 px-4">
          <Link href="/" className="mr-auto whitespace-nowrap rounded-lg py-2 text-[17px] font-semibold tracking-tight">
            Interview <span className="text-accent">Prep</span>
          </Link>
          <nav aria-label="Điều hướng chính" className="hidden md:block">
            <ul className="flex gap-1">
              {NAV.map(({ href, label }) => {
                const active = isActive(pathname, href)
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className={`inline-flex min-h-10 items-center rounded-lg px-3 text-[15px] ${active ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:bg-surface-2 hover:text-text'}`}
                    >
                      {label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          <Link
            href="/settings/"
            aria-label="Cài đặt"
            aria-current={isActive(pathname, '/settings/') ? 'page' : undefined}
            className={`inline-flex size-11 items-center justify-center rounded-lg hover:bg-surface-2 md:hidden ${isActive(pathname, '/settings/') ? 'text-accent' : 'text-text'}`}
          >
            <GearIcon />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main id="main" className="mx-auto max-w-4xl px-4 pb-28 pt-5 md:pb-12">
        {children}
      </main>

      <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="grid grid-cols-5">
          {MOBILE_NAV.map(({ href, label, Icon }) => {
            const active = isActive(pathname, href)
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[11px] leading-tight ${active ? 'font-semibold text-accent' : 'text-muted'}`}
                >
                  <Icon />
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
