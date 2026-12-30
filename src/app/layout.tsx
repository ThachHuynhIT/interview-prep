import type { Metadata, Viewport } from 'next'
import { AppShell } from '@/components/AppShell'
import { THEME_SCRIPT } from '@/lib/themeScript'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Interview Prep', template: '%s · Interview Prep' },
  description: 'Ôn phỏng vấn Frontend Engineer: ngân hàng câu hỏi, flashcard, phỏng vấn thử.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f6f3' },
    { media: '(prefers-color-scheme: dark)', color: '#111315' },
  ],
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
