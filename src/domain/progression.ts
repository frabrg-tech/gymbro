import { ageOn, DAY_MS, toDay } from './dates'
import { BAR_KG, exercise, type Exercise } from './exercises'
import type { Advice, Entry, LoggedSet, Profile, Slot, Workout } from './types'

const UPPER = new Set(['push_h', 'push_v', 'chest_fly', 'pull_h', 'pull_v', 'back_ext', 'side_delt', 'rear_delt', 'biceps', 'triceps'])

function floorKg(e: Exercise): number {
  if (e.load === 'barbell') return BAR_KG
  return e.load === 'bodyweight' ? 0 : e.step
}

/** Rounds down to a weight the gym has. */
export function toLoadable(e: Exercise, kg: number): number {
  const base = e.load === 'barbell' ? BAR_KG : 0
  const steps = Math.floor((kg - base) / e.step + 1e-6)
  return Math.max(floorKg(e), base + steps * e.step)
}

export function startingKg(e: Exercise, p: Profile, bodyKg: number, now: number): number {
  const age = ageOn(p.birthDate, toDay(now))
  const sex = p.sex === 'male' ? 1 : UPPER.has(e.pattern) ? 0.55 : 0.7
  const level = { beginner: 1, intermediate: 1.35, advanced: 1.7 }[p.level]
  const ageFactor = age < 18 ? 0.8 : age >= 65 ? 0.7 : age >= 50 ? 0.85 : 1
  // Extra body fat does not add strength, so very high body weights are capped.
  const leanish = Math.min(bodyKg, 30 * (p.heightCm / 100) ** 2)
  return toLoadable(e, e.startRatio * leanish * sex * level * ageFactor)
}

interface Session {
  kg: number
  /** Worst set at that weight. */
  worst: number
  complete: boolean
  entry: Entry
  at: number
}

function summarise(entry: Entry, at: number): Session | null {
  const done = entry.sets.filter((s) => s.done && s.amount > 0)
  if (!done.length) return null
  const top = Math.max(...done.map((s) => s.kg))
  // Someone who took weight off during the exercise found the right weight at the end.
  const kg = done.at(-1)!.kg
  const counted = done.filter((s) => s.kg === kg)
  const complete = (kg < top ? done : counted).length >= entry.slot.sets
  return { kg, worst: Math.min(...counted.map((s) => s.amount)), complete, entry, at }
}

/** Newest first. */
export function sessionsOf(exerciseId: string, finished: Workout[]): Session[] {
  return finished
    .flatMap((w) => w.entries.filter((e) => e.slot.exerciseId === exerciseId).map((e) => summarise(e, w.finishedAt ?? w.startedAt)))
    .filter((s): s is Session => s !== null)
    .sort((a, b) => b.at - a.at)
}

const LAYOFF_DAYS = 21
const LONG_LAYOFF_DAYS = 60

/**
 * Measured from any workout, because with few sessions a week an exercise can take a month to come round again.
 * One exercise left out for a long time still restarts lighter.
 */
function layoff(lastAt: number, finished: Workout[], now: number): { cut: number; days: number } | null {
  const days = (at: number) => Math.floor((now - at) / DAY_MS)
  const idle = days(Math.max(...finished.map((w) => w.finishedAt ?? 0)))
  if (idle >= LAYOFF_DAYS) return { cut: idle >= LONG_LAYOFF_DAYS ? 0.8 : 0.9, days: idle }
  return days(lastAt) >= LONG_LAYOFF_DAYS ? { cut: 0.9, days: days(lastAt) } : null
}

const MAX_FREE_REPS = 30
const MAX_HOLD_SEC = 120

/** Double progression: fill the rep range first, then add weight and start the range again. */
export function advise(slot: Slot, finished: Workout[], p: Profile, bodyKg: number, now: number): Advice {
  const e = exercise(slot.exerciseId)
  const unit = e.timed ? 'seconds' : 'reps'
  const [last, before] = sessionsOf(slot.exerciseId, finished)

  if (!last) {
    const kg = startingKg(e, p, bodyKg, now)
    const reason = e.load === 'bodyweight' ? 'First time. Stop each set when you could still do two more.' : 'First time. This is a careful estimate from your body weight, age and level. Change it if the first set feels wrong.'
    return { kind: 'first_time', kg, amount: slot.min, reason }
  }

  const away = layoff(last.at, finished, now)
  if (away) {
    const kg = last.kg > 0 ? toLoadable(e, last.kg * away.cut) : 0
    return { kind: 'welcome_back', kg, amount: slot.min, reason: `${away.days} days away from this. Start a little lighter and you will be back quickly.` }
  }

  const unloaded = e.load === 'bodyweight' && last.kg === 0
  const { effort } = last.entry
  const cap = !unloaded ? slot.max : e.timed ? MAX_HOLD_SEC : MAX_FREE_REPS
  const missed = (s: Session) => s.worst < s.entry.slot.min

  if (last.worst < slot.min) {
    if (!missed(last) && last.kg > floorKg(e)) {
      const kg = toLoadable(e, (last.kg * (1 + last.worst / 30)) / (1 + (slot.min + 2) / 30))
      return { kind: 'deload', kg, amount: slot.min, reason: `Your plan now uses ${slot.min} to ${slot.max} ${unit}, so the weight is set to match.` }
    }
    const stuck = before && before.kg <= last.kg && missed(last) && missed(before)
    if (stuck && !unloaded && last.kg > floorKg(e)) {
      return { kind: 'deload', kg: toLoadable(e, Math.min(last.kg * 0.9, last.kg - e.step)), amount: slot.min, reason: `Two sessions below ${slot.min} ${unit}. Drop 10%, get clean reps, then build up again.` }
    }
    const amount = unloaded ? Math.min(slot.min, last.worst + 1) : slot.min
    return { kind: 'repeat', kg: last.kg, amount, reason: `Last time one set stopped at ${last.worst}. Same weight, aim for ${amount} ${unit} in every set.` }
  }
  if (!last.complete) {
    return { kind: 'repeat', kg: last.kg, amount: Math.min(cap, last.worst), reason: `You did not do all ${slot.sets} sets at this weight last time. Finish them all today.` }
  }
  if (effort === 'brutal') {
    return { kind: 'repeat', kg: last.kg, amount: Math.min(cap, last.worst), reason: 'Last time was very hard. Repeat it until it feels under control.' }
  }

  const jump = e.timed ? 5 : 1
  if (unloaded) {
    if (last.worst >= cap) return { kind: 'repeat', kg: 0, amount: cap, reason: 'You have outgrown this one. Add weight, or swap it for a harder exercise.' }
    const amount = Math.min(cap, last.worst + jump * (effort === 'easy' ? 2 : 1))
    return { kind: 'add_reps', kg: 0, amount, reason: `You did ${last.worst} ${unit} in every set. Go for ${amount}.` }
  }

  const full = last.worst >= slot.max
  if (full || effort === 'easy') {
    const steps = full && effort === 'easy' ? 2 : 1
    const kg = last.kg + e.step * steps
    const reason = full ? `You reached ${slot.max} ${unit} in every set. Time for more weight.` : 'You said it was too easy, so the weight goes up early.'
    return { kind: 'add_weight', kg, amount: slot.min, reason }
  }
  const amount = Math.min(slot.max, last.worst + jump)
  return { kind: 'add_reps', kg: last.kg, amount, reason: `Same weight, one step more: ${amount} ${unit}. At ${slot.max} in every set, the weight goes up.` }
}

export function freshSets(slot: Slot, advice: Advice): LoggedSet[] {
  return Array.from({ length: slot.sets }, () => ({ kg: advice.kg, amount: advice.amount, done: false }))
}

export interface WarmUpSet {
  kg: number
  reps: number
}

/** Only worth doing when the working weight is clearly above an empty bar or light dumbbell. */
export function warmUp(e: Exercise, kg: number): WarmUpSet[] {
  if (e.load === 'bodyweight' || kg < 20) return []
  const light = toLoadable(e, kg * 0.5)
  const near = toLoadable(e, kg * 0.75)
  return [
    { kg: light, reps: 8 },
    { kg: near, reps: 4 },
  ].filter((s, i, all) => s.kg < kg && s.kg !== all[i - 1]?.kg)
}

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const

/** Plates for one side of the bar, heaviest first. */
export function platesPerSide(kg: number): number[] {
  let rest = (kg - BAR_KG) / 2
  const out: number[] = []
  for (const plate of PLATES) {
    while (rest >= plate - 1e-6) {
      out.push(plate)
      rest -= plate
    }
  }
  return out
}
