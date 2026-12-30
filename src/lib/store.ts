'use client'
// A tiny external store over localStorage, read with useSyncExternalStore.
// On the server (static export) the snapshot is null, so pages render a placeholder
// until the browser has loaded the saved data. This avoids hydration mismatches.
import { useSyncExternalStore } from 'react'
import { type AppData, loadData } from './data'

export const STORAGE_KEY = 'interview-prep:data'

let current: AppData | null = null
let loadError: string | undefined
const listeners = new Set<() => void>()

function ensureLoaded(): AppData {
  if (current === null) {
    let raw: string | null = null
    try {
      raw = window.localStorage.getItem(STORAGE_KEY)
    } catch {
      loadError = 'Trình duyệt chặn localStorage, dữ liệu sẽ không được lưu.'
    }
    const r = loadData(raw)
    current = r.data
    loadError ??= r.error
  }
  return current
}

function emit() {
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return
    current = loadData(e.newValue).data
    emit()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Replace the data and persist it. Returns an error message if saving failed. */
export function setData(update: AppData | ((prev: AppData) => AppData)): string | undefined {
  const next = typeof update === 'function' ? update(ensureLoaded()) : update
  current = next
  emit()
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    return 'Không lưu được vào localStorage (có thể đã đầy hoặc bị chặn).'
  }
}

export function getLoadError(): string | undefined {
  return loadError
}

/** The saved data, or null during server rendering / before hydration. */
export function useAppData(): AppData | null {
  return useSyncExternalStore(subscribe, ensureLoaded, () => null)
}
