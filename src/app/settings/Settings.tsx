'use client'
import { useRef, useState } from 'react'
import { btn, Card, field, Loading } from '@/components/ui'
import { type AppData, emptyData, makeBackup, parseBackup } from '@/lib/data'
import { dayString } from '@/lib/dates'
import { setData, useAppData } from '@/lib/store'
import { type ThemeChoice, setTheme, useTheme } from '@/lib/theme'

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'Hệ thống' },
  { value: 'light', label: 'Sáng' },
  { value: 'dark', label: 'Tối' },
]

type Msg = { kind: 'ok' | 'error'; text: string } | null

export function Settings() {
  const data = useAppData()
  const theme = useTheme()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ name: string; data: AppData } | null>(null)
  const [msg, setMsg] = useState<Msg>(null)

  if (!data) return <Loading />

  const save = (next: AppData, okText: string) => {
    const err = setData(next)
    setMsg(err ? { kind: 'error', text: err } : { kind: 'ok', text: okText })
  }

  const download = () => {
    const blob = new Blob([makeBackup(data)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `interview-prep-backup-${dayString()}.json`
    // Attach before clicking (Firefox needs it) and revoke later: revoking right away can cancel the download.
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    setMsg({ kind: 'ok', text: 'Đã tải file sao lưu.' })
  }

  const onFile = async (file: File | undefined) => {
    setPending(null)
    if (!file) return
    if (file.size > 5_000_000) {
      setMsg({ kind: 'error', text: 'File quá lớn (hơn 5 MB), không phải file sao lưu hợp lệ.' })
      return
    }
    const r = parseBackup(await file.text())
    if (r.ok) {
      setPending({ name: file.name, data: r.value })
      setMsg(null)
    } else setMsg({ kind: 'error', text: r.error })
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="space-y-4">
      {msg && (
        <p role={msg.kind === 'error' ? 'alert' : 'status'} className={`rounded-xl border p-3 ${msg.kind === 'error' ? 'border-danger/40 text-danger' : 'border-accent/40 text-accent'}`}>
          {msg.text}
        </p>
      )}

      <Card>
        <fieldset>
          <legend className="text-lg font-semibold">Giao diện</legend>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <label
                key={t.value}
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-2 text-center text-[15px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${(theme ?? 'system') === t.value ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-border'}`}
              >
                <input type="radio" name="theme" value={t.value} checked={(theme ?? 'system') === t.value} onChange={() => setTheme(t.value)} className="sr-only" />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card>
        <label className="block">
          <span className="text-lg font-semibold">Thẻ mới mỗi ngày</span>
          <span className="mt-1 block text-sm text-muted">Số câu chưa học được đưa vào flashcard mỗi ngày (0–100).</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            value={data.settings.newPerDay}
            onChange={(e) => {
              const n = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)))
              setData({ ...data, settings: { ...data.settings, newPerDay: n } })
            }}
            className={`${field} mt-3 max-w-32`}
          />
        </label>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Sao lưu / Khôi phục</h2>
        <p className="mt-1 text-sm text-muted">
          Dữ liệu chỉ nằm trong trình duyệt này ({Object.keys(data.cards).length} thẻ đã học, {data.reviews.length} lượt ôn, {Object.keys(data.mcq).length} câu trắc nghiệm đã làm). Tải file JSON để chuyển máy hoặc
          phòng khi xoá dữ liệu trình duyệt.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="button" className={`${btn.base} ${btn.primary}`} onClick={download}>
            Tải file sao lưu
          </button>
          <label className={`${btn.base} ${btn.secondary} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}>
            Chọn file để khôi phục
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
        </div>
        {pending && (
          <div className="mt-4 rounded-lg border border-warn/50 bg-warn-soft p-3">
            <p className="text-[15px]">
              File <strong className="break-all">{pending.name}</strong> hợp lệ: {Object.keys(pending.data.cards).length} thẻ, {pending.data.reviews.length} lượt ôn.
              Khôi phục sẽ <strong>thay thế toàn bộ</strong> dữ liệu hiện tại.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                className={`${btn.base} ${btn.primary}`}
                onClick={() => {
                  save(pending.data, 'Đã khôi phục dữ liệu từ file.')
                  setPending(null)
                }}
              >
                Thay thế dữ liệu hiện tại
              </button>
              <button type="button" className={`${btn.base} ${btn.secondary}`} onClick={() => setPending(null)}>
                Huỷ
              </button>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Xoá tiến độ</h2>
        <p className="mt-1 text-sm text-muted">Xoá toàn bộ lịch ôn và lịch sử. Nên tải file sao lưu trước.</p>
        <button
          type="button"
          className={`${btn.base} ${btn.danger} mt-3`}
          onClick={() => {
            if (window.confirm('Xoá toàn bộ tiến độ? Không thể hoàn tác nếu bạn chưa sao lưu.')) save(emptyData(), 'Đã xoá tiến độ.')
          }}
        >
          Xoá toàn bộ tiến độ
        </button>
      </Card>
    </div>
  )
}
