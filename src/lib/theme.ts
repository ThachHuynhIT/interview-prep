'use client'
import { useSyncExternalStore } from 'react'
import { THEME_KEY } from './themeScript'

export type ThemeChoice = 'system' | 'light' | 'dark'
const listeners = new Set<() => void>()

function read(): ThemeChoice {
  try {
    const t = localStorage.getItem(THEME_KEY)
    return t === 'light' || t === 'dark' ? t : 'system'
  } catch {
    return 'system'
  }
}

export function applyTheme(choice: ThemeChoice) {
  const dark = choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}

export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, choice)
  } catch {}
  applyTheme(choice)
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  const mq = matchMedia('(prefers-color-scheme: dark)')
  const onSystem = () => {
    if (read() === 'system') applyTheme('system')
    l()
  }
  mq.addEventListener('change', onSystem)
  return () => {
    listeners.delete(l)
    mq.removeEventListener('change', onSystem)
  }
}

export function useTheme(): ThemeChoice | null {
  return useSyncExternalStore(subscribe, read, () => null)
}
