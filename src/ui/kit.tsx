import { Check, X } from 'lucide-react'
import { num } from './format'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'

export function NumberField({ label, value, onChange, suffix, hideLabel = false, autoFocus = false, error, max = Infinity }: {
  label: string
  value: number | null
  /** Receives `null` while the text is empty or not a number. */
  onChange: (n: number | null) => void
  suffix?: string
  hideLabel?: boolean
  autoFocus?: boolean
  error?: string | undefined
  max?: number
}) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const before = useRef(value)
  /** Whether this edit passed on a number. `value` can lag behind it, because saving takes a moment. */
  const sent = useRef(false)
  const settled = value === null ? '' : String(Math.round(value * 100) / 100)
  return (
    <div className="field">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>{label}</label>
      <div className="number">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          value={draft ?? settled}
          onFocus={(e) => {
            before.current = value
            sent.current = false
            setDraft(settled)
            e.target.select()
          }}
          onBlur={() => {
            // Deleting digit by digit saves the shorter numbers on the way. If the owner keeps a value
            // even when the field is emptied, go back to the one from before the edit.
            if (draft?.trim() === '' && value !== null && sent.current) onChange(before.current)
            setDraft(null)
          }}
          onChange={(e) => {
            const text = e.target.value
            setDraft(text)
            const n = Number(text.trim().replace(',', '.'))
            const valid = text.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= max
            if (valid) sent.current = true
            onChange(valid ? n : null)
          }}
        />
        {suffix && <span aria-hidden="true">{suffix}</span>}
      </div>
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

export interface Option<T> {
  value: T
  label: string
  hint?: string
}

export function Choice<T extends string | number>({ label, options, value, onChange, layout = 'row' }: { label: string; options: Option<T>[]; value: T; onChange: (v: T) => void; layout?: 'row' | 'stack' }) {
  const name = useId()
  return (
    <fieldset className={`choice ${layout}`}>
      <legend>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
            <span>
              <b>{o.label}</b>
              {o.hint && <small>{o.hint}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function MultiChoice<T extends string>({ label, hint, options, value, onChange }: { label: string; hint: string; options: Option<T>[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <fieldset className="choice row">
      <legend>{label}</legend>
      <p className="hint">{hint}</p>
      <div>
        {options.map((o) => (
          <label key={o.value}>
            <input type="checkbox" checked={value.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))} />
            <span><b>{o.label}</b></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={heading}
      onCancel={(e) => {
        // React also passes on the event of a sheet opened on top of this one.
        if (e.target !== ref.current) return
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-body">
        <header>
          <h2 id={heading}>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function Meter({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  const over = value > target * 1.1
  return (
    <div className="meter">
      <div>
        <span>{label}</span>
        <span className="tnum"><b>{num(Math.round(value))}</b> / {num(Math.round(target))} {unit}</span>
      </div>
      <div className="track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={Math.round(target)} aria-valuenow={Math.round(Math.min(value, target))} aria-valuetext={`${Math.round(value)} of ${Math.round(target)} ${unit}`}>
        <i style={{ width: `${target > 0 ? Math.min(100, (value / target) * 100) : 0}%` }} />
      </div>
      {over && <small>{Math.round(value - target)} {unit} over</small>}
    </div>
  )
}

interface Toast {
  id: number
  text: string
  undo?: (() => void) | undefined
}

let toast: Toast | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function setToast(next: Toast | null) {
  toast = next
  listeners.forEach((l) => l())
}

export function notify(text: string, undo?: () => void): void {
  clearTimeout(timer)
  setToast({ id: Date.now(), text, undo })
  timer = setTimeout(() => setToast(null), undo ? 6000 : 3500)
}

export function Toaster() {
  const current = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => toast)
  return (
    <div className="toaster" role="status">
      {current && (
        <div className="toast" key={current.id}>
          {!current.undo && <Check size={18} aria-hidden="true" />}
          <span>{current.text}</span>
          {current.undo && <button onClick={() => { current.undo?.(); setToast(null) }}>Undo</button>}
        </div>
      )}
    </div>
  )
}
