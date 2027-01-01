import { shiftDay, toDay, weekStart } from './dates'
import { exercise } from './exercises'
import { weeklyRate } from './nutrition'
import type { Day, Goal, LoggedSet, Muscle, WeighIn, Workout } from './types'

const MAX_E1RM_REPS = 12

/** Epley estimate. `null` above 12 reps, where it stops being reliable. */
export function oneRepMax(kg: number, reps: number): number | null {
  if (kg <= 0 || reps < 1 || reps > MAX_E1RM_REPS) return null
  return reps === 1 ? kg : kg * (1 + reps / 30)
}

const doneSets = (w: Workout, exerciseId: string): LoggedSet[] => w.entries.filter((e) => e.slot.exerciseId === exerciseId).flatMap((e) => e.sets.filter((s) => s.done && s.amount > 0))

export function volume(w: Workout): number {
  return w.entries.flatMap((e) => e.sets).reduce((sum, s) => sum + (s.done ? s.kg * s.amount : 0), 0)
}

export interface Best {
  kg: number
  amount: number
}

/** Heaviest set, then most reps at that weight. */
export function bestSet(workouts: Workout[], exerciseId: string): Best | null {
  const sets = workouts.flatMap((w) => doneSets(w, exerciseId))
  return sets.reduce<Best | null>((b, s) => (!b || s.kg > b.kg || (s.kg === b.kg && s.amount > b.amount) ? { kg: s.kg, amount: s.amount } : b), null)
}

export interface PersonalRecord {
  exerciseId: string
  before: Best
  now: Best
}

/** The first session of an exercise sets the baseline and is not a record. */
export function recordsIn(workout: Workout, earlier: Workout[]): PersonalRecord[] {
  return [...new Set(workout.entries.map((e) => e.slot.exerciseId))].flatMap((exerciseId) => {
    const before = bestSet(earlier, exerciseId)
    const now = bestSet([workout], exerciseId)
    if (!before || !now) return []
    return now.kg > before.kg || (now.kg === before.kg && now.amount > before.amount) ? [{ exerciseId, before, now }] : []
  })
}

export interface LiftPoint {
  at: number
  value: number
}

/** Estimated one-rep max over time, or best reps / seconds for unloaded work. */
export function liftHistory(finished: Workout[], exerciseId: string): { unit: 'kg' | 'reps' | 's'; points: LiftPoint[] } {
  const e = exercise(exerciseId)
  const loaded = e.load !== 'bodyweight'
  const points = finished.flatMap((w) => {
    const sets = doneSets(w, exerciseId)
    const values = sets.map((s) => (loaded ? oneRepMax(s.kg, Math.min(s.amount, MAX_E1RM_REPS)) : s.amount)).filter((v): v is number => v !== null)
    return values.length ? [{ at: w.startedAt, value: Math.max(...values) }] : []
  })
  return { unit: loaded ? 'kg' : e.timed ? 's' : 'reps', points: points.sort((a, b) => a.at - b.at) }
}

/** The main muscle counts as a full set and the helpers as half. */
export function weeklySets(finished: Workout[], today: Day): { muscle: Muscle; sets: number }[] {
  const from = shiftDay(today, -6)
  const count = new Map<Muscle, number>()
  for (const w of finished) {
    const day = toDay(w.startedAt)
    if (day < from || day > today) continue
    for (const entry of w.entries) {
      const done = entry.sets.filter((s) => s.done).length
      exercise(entry.slot.exerciseId).muscles.forEach((m, i) => count.set(m, (count.get(m) ?? 0) + done * (i === 0 ? 1 : 0.5)))
    }
  }
  const all: Muscle[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core']
  return all.map((muscle) => ({ muscle, sets: count.get(muscle) ?? 0 }))
}

export function trainedDays(finished: Workout[]): Set<Day> {
  return new Set(finished.map((w) => toDay(w.startedAt)))
}

/** Main muscles of every set done on that day. */
export function musclesTrained(finished: Workout[], day: Day): Set<Muscle> {
  const entries = finished.filter((w) => toDay(w.startedAt) === day).flatMap((w) => w.entries)
  return new Set(entries.filter((e) => e.sets.some((s) => s.done)).map((e) => exercise(e.slot.exerciseId).muscles[0]!))
}

/** Weeks in a row that hit the target. The current week only counts once it is complete. */
export function weekStreak(finished: Workout[], perWeek: number, today: Day): number {
  const count = new Map<Day, number>()
  for (const w of finished) {
    const week = weekStart(toDay(w.startedAt))
    count.set(week, (count.get(week) ?? 0) + 1)
  }
  const hit = (week: Day) => (count.get(week) ?? 0) >= perWeek
  let week = weekStart(today)
  let streak = hit(week) ? 1 : 0
  for (week = shiftDay(week, -7); hit(week); week = shiftDay(week, -7)) streak++
  return streak
}

export interface GoalProgress {
  current: number
  ratio: number
  reached: boolean
  forecast: string | null
}

export function goalProgress(goal: Goal, finished: Workout[], weighIns: WeighIn[], today: Day): GoalProgress {
  const clamp = (n: number) => Math.min(1, Math.max(0, n))
  switch (goal.kind) {
    case 'sessions': {
      const current = finished.filter((w) => (w.finishedAt ?? 0) >= goal.createdAt).length
      return { current, ratio: clamp(current / goal.target), reached: current >= goal.target, forecast: null }
    }
    case 'lift': {
      const current = Math.max(goal.startKg, bestSet(finished, goal.exerciseId)?.kg ?? 0)
      const span = goal.targetKg - goal.startKg
      return { current, ratio: span > 0 ? clamp((current - goal.startKg) / span) : 1, reached: current >= goal.targetKg, forecast: null }
    }
    case 'body_weight': {
      const current = weighIns.at(-1)?.kg ?? goal.startKg
      const span = goal.targetKg - goal.startKg
      const left = goal.targetKg - current
      const reached = span < 0 ? left >= 0 : left <= 0
      const rate = weeklyRate(weighIns, today)
      const weeks = rate ? left / rate : null
      const forecast = reached || weeks === null ? null : weeks > 0 && weeks < 104 ? `About ${Math.max(1, Math.round(weeks))} weeks at your current pace.` : 'Your weight is not moving towards this goal right now.'
      return { current, ratio: span === 0 ? 1 : clamp((current - goal.startKg) / span), reached, forecast }
    }
  }
}
