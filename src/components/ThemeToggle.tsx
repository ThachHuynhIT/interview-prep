'use client'
import { type ThemeChoice, setTheme, useTheme } from '@/lib/theme'
import { MonitorIcon, MoonIcon, SunIcon } from './icons'

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: 'light', light: 'dark', dark: 'system' }
const LABEL: Record<ThemeChoice, string> = { system: 'theo hệ thống', light: 'sáng', dark: 'tối' }

export function ThemeToggle() {
  const theme = useTheme() ?? 'system'
  const Icon = theme === 'light' ? SunIcon : theme === 'dark' ? MoonIcon : MonitorIcon
  return (
    <button
      type="button"
      onClick={() => setTheme(NEXT[theme])}
      aria-label={`Giao diện: ${LABEL[theme]}. Bấm để đổi sang ${LABEL[NEXT[theme]]}`}
      title={`Giao diện: ${LABEL[theme]}`}
      className="inline-flex size-11 items-center justify-center rounded-lg text-text hover:bg-surface-2"
    >
      <Icon />
    </button>
  )
}
