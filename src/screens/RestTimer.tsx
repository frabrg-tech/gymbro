import { useEffect, useSyncExternalStore } from 'react'
import { clock } from '../ui/format'
import { useNow } from '../ui/hooks'

interface Timer {
  label: 'Rest' | 'Hold' | 'Warm-up'
  endsAt: number
  totalSec: number
}

/** Survives a reload, because phones drop background tabs during a rest. */
const KEY = 'gymbro-timer'

function load(): Timer | null {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Timer | null
    return t && t.endsAt > Date.now() ? t : null
  } catch {
    return null
  }
}

let timer = load()
const listeners = new Set<() => void>()

function set(next: Timer | null) {
  timer = next
  if (next) localStorage.setItem(KEY, JSON.stringify(next))
  else localStorage.removeItem(KEY)
  listeners.forEach((l) => l())
}

export const startTimer = (label: Timer['label'], sec: number) => set({ label, endsAt: Date.now() + sec * 1000, totalSec: sec })
export const stopTimer = () => set(null)

let audio: AudioContext | null = null

/** Browsers only allow sound that was unlocked by a tap. */
export function prepareSound(): void {
  audio ??= new AudioContext()
  void audio.resume()
}

function alarm() {
  navigator.vibrate?.([200, 100, 200])
  if (audio?.state !== 'running') return
  for (const at of [0, 0.25]) {
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    tone.frequency.value = 880
    gain.gain.setValueAtTime(0.25, audio.currentTime + at)
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + 0.2)
    tone.connect(gain).connect(audio.destination)
    tone.start(audio.currentTime + at)
    tone.stop(audio.currentTime + at + 0.2)
  }
}

export function RestTimer() {
  const current = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => timer)
  return current && <Countdown timer={current} />
}

function Countdown({ timer }: { timer: Timer }) {
  const now = useNow(250)
  const left = Math.max(0, Math.ceil((timer.endsAt - now) / 1000))
  const over = left === 0

  useEffect(() => {
    if (!over) return
    alarm()
    stopTimer()
  }, [over])

  return (
    <aside className="timer" aria-label={`${timer.label} timer`}>
      <i style={{ width: `${Math.min(100, (left / timer.totalSec) * 100)}%` }} />
      <span>{timer.label}</span>
      <b className="tnum" role="timer">{clock(left)}</b>
      <button onClick={() => set({ ...timer, endsAt: timer.endsAt + 30_000, totalSec: timer.totalSec + 30 })}>+30 s</button>
      <button onClick={stopTimer}>Skip</button>
    </aside>
  )
}
