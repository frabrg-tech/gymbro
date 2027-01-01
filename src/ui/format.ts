import { daysBetween, fromDay } from '../domain/dates'
import type { Day, Focus, Joint, Level, MealSlot, Muscle } from '../domain/types'

const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })
const precise = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 })

export const num = (n: number) => number.format(n)
export const kg = (n: number) => `${precise.format(n)} kg`
export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
export const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`

const long = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

export const longDate = (day: Day) => long.format(fromDay(day))
export const shortDate = (at: number | Date) => short.format(at)

export function relativeDay(day: Day, today: Day): string {
  const ago = daysBetween(day, today)
  if (ago === 0) return 'Today'
  if (ago === 1) return 'Yesterday'
  if (ago === -1) return 'Tomorrow'
  return shortDate(fromDay(day))
}

export const FOCUS_LABEL: Record<Focus, string> = { muscle: 'Build muscle', strength: 'Get stronger', fat_loss: 'Lose fat', health: 'Stay healthy' }
export const LEVEL_LABEL: Record<Level, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }
export const JOINT_LABEL: Record<Joint, string> = { shoulder: 'Shoulders', lower_back: 'Lower back', knee: 'Knees', wrist: 'Wrists' }
export const MEAL_LABEL: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' }
export const MEALS = Object.keys(MEAL_LABEL) as MealSlot[]
export const muscleLabel = (m: Muscle) => m[0]!.toUpperCase() + m.slice(1)
