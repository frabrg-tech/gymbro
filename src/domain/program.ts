import { ageOn } from './dates'
import { EXERCISES, exercise, type Exercise, type Pattern } from './exercises'
import type { Day, Muscle, Prescription, Profile, Program, ProgramDay, Slot, Workout } from './types'

interface DayTemplate {
  id: string
  name: string
  /** Most important first, because short sessions drop the tail. */
  patterns: Pattern[]
}

const FULL_A: DayTemplate = { id: 'full-a', name: 'Full body A', patterns: ['squat', 'push_h', 'pull_h', 'core', 'biceps', 'calf', 'side_delt', 'hamstring'] }
const FULL_B: DayTemplate = { id: 'full-b', name: 'Full body B', patterns: ['hinge', 'push_v', 'pull_v', 'lunge', 'triceps', 'core', 'quad', 'calf'] }
const FULL_C: DayTemplate = { id: 'full-c', name: 'Full body C', patterns: ['lunge', 'push_h', 'pull_v', 'hamstring', 'core', 'side_delt', 'triceps', 'biceps'] }
const UPPER_A: DayTemplate = { id: 'upper-a', name: 'Upper body A', patterns: ['push_h', 'pull_h', 'push_v', 'pull_v', 'biceps', 'triceps', 'side_delt'] }
const LOWER_A: DayTemplate = { id: 'lower-a', name: 'Lower body A', patterns: ['squat', 'hamstring', 'lunge', 'calf', 'core', 'quad'] }
const UPPER_B: DayTemplate = { id: 'upper-b', name: 'Upper body B', patterns: ['push_v', 'pull_v', 'push_h', 'pull_h', 'side_delt', 'triceps', 'biceps'] }
const LOWER_B: DayTemplate = { id: 'lower-b', name: 'Lower body B', patterns: ['hinge', 'lunge', 'quad', 'hamstring', 'core', 'calf'] }
const PUSH: DayTemplate = { id: 'push', name: 'Push', patterns: ['push_h', 'push_v', 'side_delt', 'triceps', 'push_h', 'core'] }
const PULL: DayTemplate = { id: 'pull', name: 'Pull', patterns: ['pull_v', 'pull_h', 'biceps', 'hinge', 'core', 'pull_h'] }
const LEGS: DayTemplate = { id: 'legs', name: 'Legs', patterns: ['squat', 'hinge', 'quad', 'hamstring', 'calf', 'core'] }
const again = (t: DayTemplate): DayTemplate => ({ ...t, id: `${t.id}-2`, name: `${t.name} 2` })

const SPLITS: Record<2 | 3 | 4 | 5 | 6, { name: string; why: string; days: DayTemplate[] }> = {
  2: { name: 'Full body, twice a week', why: 'With two sessions, every session trains the whole body so nothing waits a full week.', days: [FULL_A, FULL_B] },
  3: { name: 'Full body, three times a week', why: 'Three full-body days let you practise each movement often, which is where early strength comes from.', days: [FULL_A, FULL_B, FULL_C] },
  4: { name: 'Upper / lower', why: 'Four days split into upper and lower body train each muscle twice and leave two days to recover.', days: [UPPER_A, LOWER_A, UPPER_B, LOWER_B] },
  5: { name: 'Upper / lower + push / pull / legs', why: 'Five days spread the work so each muscle is trained about twice a week.', days: [UPPER_A, LOWER_A, PUSH, PULL, LEGS] },
  6: { name: 'Push / pull / legs', why: 'Six shorter-focus days train each muscle twice a week with fresh muscles each day.', days: [PUSH, PULL, LEGS, again(PUSH), again(PULL), again(LEGS)] },
}

const COMPOUND = new Set<Pattern>(['squat', 'hinge', 'lunge', 'push_h', 'push_v', 'pull_h', 'pull_v'])

/** Where to look when a pattern has no suitable exercise for this person. */
const FALLBACK: Partial<Record<Pattern, Pattern>> = {
  squat: 'hinge',
  lunge: 'hinge',
  push_v: 'side_delt',
  side_delt: 'push_v',
  biceps: 'pull_h',
  triceps: 'push_h',
  hamstring: 'hinge',
  quad: 'lunge',
  push_h: 'triceps',
  chest_fly: 'push_h',
  rear_delt: 'pull_v',
  glute_iso: 'hinge',
}

function suits(e: Exercise, p: Profile): boolean {
  return e.setups.includes(p.setup) && !e.stresses.some((j) => p.protect.includes(j)) && (e.beginnerFriendly || p.level !== 'beginner')
}

function candidates(pattern: Pattern, p: Profile): Exercise[] {
  const fit = EXERCISES.filter((e) => e.pattern === pattern && suits(e, p))
  return p.level === 'beginner' ? fit : fit.sort((a, b) => Number(a.beginnerFriendly) - Number(b.beginnerFriendly))
}

/** Unloaded versions of big lifts are for people without equipment or with a joint to protect. */
const isStopgap = (e: Exercise, p: Profile) => p.setup !== 'bodyweight' && e.load === 'bodyweight' && e.beginnerFriendly && COMPOUND.has(e.pattern)

interface Choice {
  today: Set<string>
  /** Times each exercise is already used this week. */
  week: Map<string, number>
  /** Limits the choice to exercises that train one of these. */
  only?: Set<Muscle>
}

/** Prefers the muscles asked for, then exercises used least this week, so repeated patterns bring variety. */
function pick(pattern: Pattern, p: Profile, { today, week, only }: Choice): Exercise | null {
  const rank = (e: Exercise) => [Number(isStopgap(e, p)), only && !only.has(e.muscles[0]!) ? 1 : 0, week.get(e.id) ?? 0]
  const seen = new Set<Pattern>()
  for (let at: Pattern | undefined = pattern; at && !seen.has(at); at = FALLBACK[at]) {
    seen.add(at)
    const free = candidates(at, p).filter((e) => !today.has(e.id) && (!only || e.muscles.some((m) => only.has(m))))
    const best = free.sort((a, b) => {
      const [x, y] = [rank(a), rank(b)]
      return x[0]! - y[0]! || x[1]! - y[1]! || x[2]! - y[2]!
    })[0]
    if (best) return best
  }
  return null
}

export function prescribe(e: Exercise, p: Profile, today: Day): Prescription {
  const age = ageOn(p.birthDate, today)
  const extraRest = age >= 50 ? 30 : 0
  const compound = COMPOUND.has(e.pattern)
  const sets = compound ? { beginner: 3, intermediate: 3, advanced: 4 }[p.level] : p.level === 'beginner' ? 2 : 3
  if (e.timed) return { sets, min: 20, max: 60, restSec: 60 }
  if (e.load === 'bodyweight') return { sets, min: 8, max: 20, restSec: 75 + extraRest }
  if (!compound) return { sets, min: 10, max: 15, restSec: 75 }

  const gentle = age < 18 || age >= 60
  if (p.focus === 'health' || age >= 60) return { sets, min: 10, max: 15, restSec: 90 + extraRest }
  if (p.focus === 'strength' && !gentle) {
    if (p.level === 'beginner') return { sets, min: 6, max: 8, restSec: 150 + extraRest }
    return { sets: sets + 1, min: 4, max: 6, restSec: 180 + extraRest }
  }
  return { sets, min: 8, max: 12, restSec: (p.focus === 'fat_loss' ? 90 : 120) + extraRest }
}

const WARM_UP_MIN = 5
const SET_SEC = 40

export function estimateMinutes(slots: Prescription[]): number {
  return Math.round(WARM_UP_MIN + slots.reduce((sum, s) => sum + (s.sets * (SET_SEC + s.restSec)) / 60, 0))
}

const MIN_SLOTS = 3

/** Picks exercises in order of importance until the session is full. */
function fill(patterns: Pattern[], p: Profile, today: Day, week: Map<string, number>, only?: Set<Muscle>): Slot[] {
  const used = new Set<string>()
  const slots: Slot[] = []
  for (const pattern of patterns) {
    const e = pick(pattern, p, { today: used, week, ...(only && { only }) })
    if (!e) continue
    const slot: Slot = { exerciseId: e.id, ...prescribe(e, p, today) }
    if (slots.length >= MIN_SLOTS && estimateMinutes([...slots, slot]) > p.sessionLength + 3) continue
    slots.push(slot)
    used.add(e.id)
    week.set(e.id, (week.get(e.id) ?? 0) + 1)
  }
  return slots
}

export function buildProgram(p: Profile, now: number, today: Day): Program {
  const lifting = p.level === 'beginner' ? (Math.min(p.daysPerWeek, 4) as 2 | 3 | 4) : p.daysPerWeek
  const split = SPLITS[lifting]
  const week = new Map<string, number>()

  const days = split.days.map(({ id, name, patterns }): ProgramDay => ({ id, name, slots: fill(patterns, p, today, week) }))

  return { name: split.name, why: explain(p, lifting, split.why, today), days, createdAt: now }
}

function explain(p: Profile, lifting: number, splitWhy: string, today: Day): string[] {
  const age = ageOn(p.birthDate, today)
  const why = [splitWhy]
  if (lifting < p.daysPerWeek) why.push(`You offered ${p.daysPerWeek} days. In your first months ${lifting} lifting days is enough, so use the others for a walk or easy cardio.`)
  if (p.level === 'beginner') why.push('The exercises are ones you can learn safely without a spotter. Barbell lifts come in when you move to intermediate.')
  if (age < 18) why.push('You are under 18, so the plan uses moderate weights and higher reps. Ask a coach to check your form.')
  else if (age >= 60) why.push('From 60 on, the plan uses higher reps and longer rests, which is easier on your joints.')
  else if (age >= 50) why.push('Rests are 30 seconds longer because recovery between sets slows down with age.')
  if (p.protect.length) why.push(`Exercises that load your ${p.protect.map((j) => j.replace('_', ' ')).join(' and ')} are left out.`)
  return why
}

export function alternatives(exerciseId: string, p: Profile, taken: string[]): Exercise[] {
  const current = exercise(exerciseId)
  const fit = EXERCISES.filter((e) => e.id !== exerciseId && !taken.includes(e.id) && e.setups.includes(p.setup) && !e.stresses.some((j) => p.protect.includes(j)))
  const same = fit.filter((e) => e.pattern === current.pattern)
  const similar = fit.filter((e) => e.pattern !== current.pattern && e.muscles[0] === current.muscles[0])
  return [...same, ...similar]
}

/** Workouts outside the plan, such as a chest-only day, do not move it forward. */
export function nextDay(program: Program, finished: Workout[]): ProgramDay {
  const last = finished.findLast((w) => program.days.some((d) => d.id === w.programDayId))
  const at = program.days.findIndex((d) => d.id === last?.programDayId)
  return program.days[(at + 1) % program.days.length]!
}

interface AreaPlan {
  label: string
  muscles: Muscle[]
  patterns: Pattern[]
}

const EVERY_MUSCLE: Muscle[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core']

/** What someone can choose to train on a given day. */
export const AREAS = {
  full: { label: 'Full body', muscles: EVERY_MUSCLE, patterns: ['squat', 'push_h', 'pull_h', 'hinge', 'push_v', 'pull_v', 'core', 'biceps', 'triceps', 'calf'] },
  chest: { label: 'Chest', muscles: ['chest'], patterns: ['push_h', 'push_h', 'chest_fly', 'push_h'] },
  back: { label: 'Back', muscles: ['back'], patterns: ['pull_v', 'pull_h', 'pull_h', 'back_ext', 'pull_v'] },
  shoulders: { label: 'Shoulders', muscles: ['shoulders'], patterns: ['push_v', 'side_delt', 'rear_delt', 'push_v'] },
  arms: { label: 'Arms', muscles: ['biceps', 'triceps'], patterns: ['biceps', 'triceps', 'biceps', 'triceps', 'triceps'] },
  legs: { label: 'Legs', muscles: ['quads', 'hamstrings', 'glutes', 'calves'], patterns: ['squat', 'hinge', 'lunge', 'hamstring', 'quad', 'calf'] },
  glutes: { label: 'Glutes', muscles: ['glutes'], patterns: ['hinge', 'lunge', 'glute_iso', 'squat', 'hinge'] },
  core: { label: 'Core', muscles: ['core'], patterns: ['core', 'core', 'core', 'core'] },
} satisfies Record<string, AreaPlan>

export type Area = keyof typeof AREAS

export const CHOSEN_DAY_ID = 'chosen'

/** A one-off workout. Several areas take turns, so a short session still covers each one. */
export function buildChosenDay(areas: Area[], p: Profile, today: Day): ProgramDay {
  const plans: AreaPlan[] = areas.map((a) => AREAS[a])
  const turns = Array.from({ length: Math.max(0, ...plans.map((a) => a.patterns.length)) }, (_, i) => plans.flatMap((a) => a.patterns[i] ?? [])).flat()
  const muscles = new Set(plans.flatMap((a) => a.muscles))
  const name = plans.map((a, i) => (i === 0 ? a.label : a.label.toLowerCase())).join(', ').replace(/, ([^,]*)$/, ' and $1')
  return { id: CHOSEN_DAY_ID, name, slots: fill(turns, p, today, new Map(), muscles) }
}
