import type { Day } from './types'

export const DAY_MS = 86_400_000

export function toDay(at: number | Date): Day {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Noon avoids a daylight-saving change moving the result to another day. */
export function fromDay(day: Day): Date {
  return new Date(`${day}T12:00:00`)
}

export function shiftDay(day: Day, by: number): Day {
  const d = fromDay(day)
  d.setDate(d.getDate() + by)
  return toDay(d)
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((fromDay(to).getTime() - fromDay(from).getTime()) / DAY_MS)
}

/** Monday of the week that contains `day`. */
export function weekStart(day: Day): Day {
  return shiftDay(day, -((fromDay(day).getDay() + 6) % 7))
}

export function ageOn(birthDate: Day, today: Day): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4))
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years
}
