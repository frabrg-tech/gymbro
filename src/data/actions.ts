import { toDay } from '../domain/dates'
import { exercise } from '../domain/exercises'
import { buildProgram, prescribe } from '../domain/program'
import { advise, freshSets } from '../domain/progression'
import { scale } from '../domain/nutrition'
import { planWarmUp } from '../domain/warmUp'
import { amountText, GRAMS } from '../domain/units'
import type { Day, Entry, Food, FoodEntry, Goal, MealSlot, Nutrients, Profile, ProgramDay, Slot, Workout } from '../domain/types'
import { db, newId, only, ONLY_KEY } from './db'

const finishedWorkouts = async () => (await db.workouts.orderBy('startedAt').toArray()).filter((w) => w.finishedAt !== null)

async function current() {
  const [profile, latest] = await Promise.all([db.profile.get(ONLY_KEY), db.weighIns.orderBy('day').last()])
  if (!profile || !latest) throw new Error('Set up your profile first.')
  return { profile, bodyKg: latest.kg }
}

export async function completeSetup(profile: Profile, kg: number): Promise<void> {
  const now = Date.now()
  const today = toDay(now)
  await db.transaction('rw', db.profile, db.program, db.weighIns, async () => {
    await db.profile.put(only(profile))
    await db.program.put(only(buildProgram(profile, now, today)))
    await db.weighIns.put({ day: today, kg })
  })
  void navigator.storage?.persist?.()
}

const PLAN_FIELDS = ['level', 'focus', 'setup', 'daysPerWeek', 'sessionLength', 'areas', 'birthDate', 'protect'] as const

/** Rebuilds the program only when something it depends on changed, so swaps survive other edits. */
export async function saveProfile(next: Profile): Promise<{ rebuilt: boolean }> {
  const { profile } = await current()
  const rebuilt = PLAN_FIELDS.some((f) => JSON.stringify(profile[f]) !== JSON.stringify(next[f]))
  const focusChanged = profile.focus !== next.focus
  await db.transaction('rw', db.profile, db.program, async () => {
    await db.profile.put(only(focusChanged ? { ...next, calorieAdjustment: 0, calorieAdjustedOn: toDay(Date.now()) } : next))
    if (rebuilt) await db.program.put(only(buildProgram(next, Date.now(), toDay(Date.now()))))
  })
  return { rebuilt }
}

export async function adjustCalories(delta: number): Promise<void> {
  await db.profile.where('key').equals(ONLY_KEY).modify((p) => {
    p.calorieAdjustment += delta
    p.calorieAdjustedOn = toDay(Date.now())
  })
}

export const weighIn = (day: Day, kg: number) => db.weighIns.put({ day, kg })

function entryFor(slot: Slot, finished: Workout[], profile: Profile, bodyKg: number): Entry {
  const advice = advise(slot, finished, profile, bodyKg, Date.now())
  return { slot, advice, sets: freshSets(slot, advice), effort: null }
}

/** Returns the workout already in progress if there is one. */
export async function startWorkout(day: ProgramDay): Promise<Workout> {
  const { profile, bodyKg } = await current()
  return db.transaction('rw', db.workouts, async () => {
    const all = await db.workouts.orderBy('startedAt').toArray()
    const open = all.find((w) => w.finishedAt === null)
    if (open) return open
    const workout: Workout = { id: newId(), programDayId: day.id, name: day.name, startedAt: Date.now(), finishedAt: null, warmUp: planWarmUp(profile.setup, all), entries: day.slots.map((s) => entryFor(s, all, profile, bodyKg)) }
    await db.workouts.add(workout)
    return workout
  })
}

export const editWorkout = (id: string, change: (w: Workout) => void) => db.workouts.where('id').equals(id).modify(change)

/** With `keep`, the program changes too, so the next session has it. */
export async function replaceExercise(workoutId: string, index: number, exerciseId: string, keep: boolean): Promise<void> {
  const { profile, bodyKg } = await current()
  const slot: Slot = { exerciseId, ...prescribe(exercise(exerciseId), profile, toDay(Date.now())) }
  const entry = entryFor(slot, await finishedWorkouts(), profile, bodyKg)
  await db.transaction('rw', db.workouts, db.program, async () => {
    const workout = await db.workouts.get(workoutId)
    const old = workout?.entries[index]
    if (!workout || !old) return
    const planned = old.plannedId ?? old.slot.exerciseId
    workout.entries[index] = keep || planned === exerciseId ? entry : { ...entry, plannedId: planned }
    await db.workouts.put(workout)
    if (!keep) return
    await db.program.where('key').equals(ONLY_KEY).modify((p) => {
      const day = p.days.find((d) => d.id === workout.programDayId)
      const at = day?.slots.findIndex((s) => s.exerciseId === planned) ?? -1
      if (day && at >= 0) day.slots[at] = slot
    })
  })
}

export async function finishWorkout(id: string): Promise<void> {
  await editWorkout(id, (w) => {
    w.finishedAt ??= Date.now()
    for (const e of w.entries) e.sets = e.sets.filter((s) => s.done)
    w.entries = w.entries.filter((e) => e.sets.length > 0)
  })
}

export const deleteWorkout = (id: string) => db.workouts.delete(id)

const entry = (e: Omit<FoodEntry, 'id' | 'addedAt'>): FoodEntry => ({ ...e, id: newId(), addedAt: Date.now() })

/** `count` is in grams when `unit` is `GRAMS`, and otherwise in one of the units of the food. */
export async function logFood(food: Food, count: number, unit: string, day: Day, meal: MealSlot): Promise<void> {
  const size = unit === GRAMS ? 1 : food.units?.find((u) => u.one === unit)?.grams
  if (!size) throw new Error(`${food.name} has no weight for "${unit}".`)
  const grams = count * size
  await db.transaction('rw', db.foodLog, db.foods, async () => {
    await db.foodLog.add(entry({ day, meal, name: food.name, grams, ...(unit !== GRAMS && { amount: amountText(count, unit) }), ...scale(food.per100, grams) }))
    await db.foods.put({ ...food, usedAt: Date.now(), lastGrams: grams, lastUnit: unit })
  })
}

export const logCalories = (name: string, nutrients: Nutrients, day: Day, meal: MealSlot) => db.foodLog.add(entry({ day, meal, name, grams: null, ...nutrients }))

export const copyMeal = (items: FoodEntry[], day: Day) => db.foodLog.bulkAdd(items.map((i) => entry({ ...i, day })))

export const removeFood = (id: string) => db.foodLog.delete(id)
export const restoreFood = (item: FoodEntry) => db.foodLog.put(item)

/** `Omit` on a union would merge its members, so this spreads it over each one. */
export type NewGoal = Goal extends infer G ? (G extends Goal ? Omit<G, 'id' | 'createdAt'> : never) : never
export const addGoal = (goal: NewGoal) => db.goals.add({ ...goal, id: newId(), createdAt: Date.now() } as Goal)
export const removeGoal = (id: string) => db.goals.delete(id)
