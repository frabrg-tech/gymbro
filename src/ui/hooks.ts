import { useEffect, useState, useSyncExternalStore } from 'react'
import { toDay } from '../domain/dates'
import type { Day } from '../domain/types'

const readHash = () => window.location.hash.replace(/^#\/?/, '')

function onHash(notify: () => void) {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

/** Path segments after `#/`. */
export function useRoute(): string[] {
  return useSyncExternalStore(onHash, readHash).split('/')
}

export function go(path: string, { replace = false } = {}): void {
  if (replace) window.location.replace(`#/${path}`)
  else window.location.hash = `/${path}`
}

/** Moves to the new day when the app is reopened or left open past midnight. */
export function useToday(): Day {
  const [today, setToday] = useState(() => toDay(Date.now()))
  useEffect(() => {
    const check = () => setToday(toDay(Date.now()))
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}

export function useNow(everyMs: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(timer)
  }, [everyMs])
  return now
}

/** Keeps the phone screen on while a workout is open. Does nothing where unsupported. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) void next.release()
        else lock = next
      } catch {
        // The browser refuses on low battery. The workout works without it.
      }
    }
    void acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', acquire)
      void lock?.release()
    }
  }, [active])
}
