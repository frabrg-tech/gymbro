import { ageOn } from './dates'
import { EXERCISES, exercise, type Exercise, type Pattern } from './exercises'
import { WARM_UP_MIN } from './warmUp'
import type { Area, Day, DaysPerWeek, Muscle, Prescription, Profile, Program, ProgramDay, Slot, Workout } from './types'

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

const needsNothing = (e: Exercise) => e.setups.includes('bodyweight')

/** Exercises without equipment come last when there is something better: in a gym always, with dumbbells for the big lifts. */
const isStopgap = (e: Exercise, p: Profile) => needsNothing(e) && (p.setup === 'gym' || (p.setup === 'dumbbells' && COMPOUND.has(e.pattern)))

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

const SET_SEC = 40

export function estimateMinutes(slots: Prescription[]): number {
  return Math.round(WARM_UP_MIN + slots.reduce((sum, s) => sum + (s.sets * (SET_SEC + s.restSec)) / 60, 0))
}

const MIN_SLOTS = 3

/** One place in a session, which may belong to a part of the body. */
interface Turn {
  pattern: Pattern
  only?: Set<Muscle>
}

/** Picks exercises in order of importance until the session is full. */
function fill(turns: Turn[], p: Profile, today: Day, week: Map<string, number>): Slot[] {
  const used = new Set<string>()
  const slots: Slot[] = []
  for (const { pattern, only } of turns) {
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

interface Split {
  name: string
  why: string[]
  days: { id: string; name: string; turns: Turn[] }[]
}

export function buildProgram(p: Profile, now: number, today: Day): Program {
  const split = p.areas.includes('full') ? balancedSplit(p) : areaSplit(p)
  const week = new Map<string, number>()
  const days = split.days.map(({ id, name, turns }): ProgramDay => ({ id, name, slots: fill(turns, p, today, week) }))
  const trained = new Set(days.flatMap((d) => d.slots.map((s) => exercise(s.exerciseId).muscles[0]!)))
  const missing = AREA_ORDER.filter((a) => p.areas.includes(a) && !AREAS[a].muscles.some((m) => trained.has(m)))
  const noRoom = missing.length ? [`There is no main exercise for ${areaNames(missing).toLowerCase()}, because of the time or equipment you have. Longer sessions or fewer parts can fix that.`] : []
  return { name: split.name, why: [...split.why, ...noRoom, ...personalNotes(p, today)], days, createdAt: now, revision: REVISION }
}

/** Raised when saved plans need new exercises. 2: gym plans use machines instead of exercises without equipment. */
const REVISION = 2

/** Brings a saved plan up to date. Days, order and every other exercise stay as they were, also the swapped ones. */
export function refreshProgram(program: Program, p: Profile, today: Day): Program {
  if ((program.revision ?? 1) >= REVISION) return program
  if (p.setup !== 'gym') return { ...program, revision: REVISION }
  const old = (s: Slot) => needsNothing(exercise(s.exerciseId))
  const week = new Map<string, number>()
  for (const s of program.days.flatMap((d) => d.slots)) if (!old(s)) week.set(s.exerciseId, (week.get(s.exerciseId) ?? 0) + 1)
  const days = program.days.map((d) => {
    const taken = new Set(d.slots.filter((s) => !old(s)).map((s) => s.exerciseId))
    const slots = d.slots.flatMap((s) => {
      if (!old(s)) return s
      const { pattern, muscles } = exercise(s.exerciseId)
      const e = pick(pattern, p, { today: taken, week, only: new Set(muscles) })
      if (!e) return []
      taken.add(e.id)
      week.set(e.id, (week.get(e.id) ?? 0) + 1)
      return { exerciseId: e.id, ...prescribe(e, p, today) }
    })
    return { ...d, slots }
  })
  return { ...program, days, revision: REVISION }
}

function liftingDays(p: Profile): DaysPerWeek {
  return p.level === 'beginner' && p.daysPerWeek > 4 ? 4 : p.daysPerWeek
}

function balancedSplit(p: Profile): Split {
  const lifting = liftingDays(p)
  const { name, why, days } = SPLITS[lifting]
  const fewer = `You offered ${p.daysPerWeek} days. In your first months ${lifting} lifting days is enough, so use the others for a walk or easy cardio.`
  const turns = (patterns: Pattern[]) => patterns.map((pattern) => ({ pattern }))
  return { name, why: lifting < p.daysPerWeek ? [why, fewer] : [why], days: days.map((d) => ({ id: d.id, name: d.name, turns: turns(d.patterns) })) }
}

const TIMES = { 1: 'once', 2: 'twice', 3: 'three times', 4: 'four times', 5: 'five times', 6: 'six times' } as const
const MAX_SAME_MUSCLE_DAYS = 3

/**
 * Up to three days, every session trains all the chosen parts and a rest day follows.
 * With more days, two groups take turns so no muscle is trained two days in a row.
 */
function areaSplit(p: Profile): Split {
  const areas = AREA_ORDER.filter((a) => p.areas.includes(a))
  const groups = splitGroups(areas)
  const wanted = liftingDays(p)
  const alternate = wanted > MAX_SAME_MUSCLE_DAYS && groups.length === 2
  const lifting = alternate ? wanted : (Math.min(wanted, MAX_SAME_MUSCLE_DAYS) as DaysPerWeek)

  const days = Array.from({ length: lifting }, (_, i) => {
    const group = alternate ? groups[i % 2]! : areas
    const round = alternate ? Math.floor(i / 2) : i
    // Each session starts where a short one would have stopped, so no part is always tired or left out.
    const first = (round * (group.length > MIN_SLOTS ? MIN_SLOTS : 1)) % group.length
    const turned = [...group.slice(first), ...group.slice(0, first)]
    const letter = 'ABC'[round]!
    return { id: `${group.join('-')}-${letter.toLowerCase()}`, name: `${areaNames(group)} ${letter}`, turns: takeTurns(turned) }
  })

  const why = [alternate ? `Your plan trains ${areaNames(areas).toLowerCase()}. The parts take turns, so each one rests while you train the other.` : `Every session trains ${areaNames(areas).toLowerCase()}. Leave at least one day between sessions.`]
  if (lifting < p.daysPerWeek) why.push(`You offered ${p.daysPerWeek} days, but ${alternate ? 'in your first months' : 'for the same muscles'} ${lifting} is enough. They grow on the days you rest.`)
  why.push('The other muscles are not in this plan. Train them now and then with "Choose what to train", or switch to full body, to stay balanced.')
  return { name: `${areaNames(areas)}, ${TIMES[lifting]} a week`, why, days }
}

/** Two halves that share no muscle, or one group when that is not possible. Legs and glutes stay together. */
function splitGroups(areas: Area[]): Area[][] {
  const clusters: Area[][] = []
  for (const area of areas) {
    const shared = clusters.find((c) => AREAS[area].muscles.some((m) => musclesIn(c).has(m)))
    if (shared) shared.push(area)
    else clusters.push([area])
  }
  if (clusters.length < 2) return [areas]
  const half = Math.ceil(clusters.length / 2)
  return [clusters.slice(0, half).flat(), clusters.slice(half).flat()]
}

function personalNotes(p: Profile, today: Day): string[] {
  const age = ageOn(p.birthDate, today)
  const notes: string[] = []
  if (p.level === 'beginner') notes.push('The exercises are ones you can learn safely without a spotter. Barbell lifts come in when you move to intermediate.')
  if (age < 18) notes.push('You are under 18, so the plan uses moderate weights and higher reps. Ask a coach to check your form.')
  else if (age >= 60) notes.push('From 60 on, the plan uses higher reps and longer rests, which is easier on your joints.')
  else if (age >= 50) notes.push('Rests are 30 seconds longer because recovery between sets slows down with age.')
  if (p.protect.length) notes.push(`Exercises that load your ${p.protect.map((j) => j.replace('_', ' ')).join(' and ')} are left out.`)
  return notes
}

/** Everything someone can do with their equipment and joints. In a gym, exercises without a machine come last. */
export function options(p: Profile, taken: string[]): Exercise[] {
  const fit = EXERCISES.filter((e) => !taken.includes(e.id) && !e.stresses.some((j) => p.protect.includes(j)))
  const spare = p.setup === 'gym' ? fit.filter((e) => !e.setups.includes('gym') && e.setups.includes('dumbbells')) : []
  return [...fit.filter((e) => e.setups.includes(p.setup)), ...spare]
}

/** Other exercises for the same muscles, the closest ones first. */
export function alternatives(exerciseId: string, p: Profile, taken: string[]): Exercise[] {
  const { pattern, muscles } = exercise(exerciseId)
  const fit = options(p, [...taken, exerciseId]).filter((e) => e.pattern === pattern || e.muscles[0] === muscles[0])
  const rank = (e: Exercise) => Number(!e.setups.includes(p.setup)) * 2 + Number(e.pattern !== pattern)
  return fit.sort((a, b) => rank(a) - rank(b))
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

export const AREAS: Record<Area, AreaPlan> = {
  full: { label: 'Full body', muscles: EVERY_MUSCLE, patterns: ['squat', 'push_h', 'pull_h', 'hinge', 'push_v', 'pull_v', 'core', 'biceps', 'triceps', 'calf'] },
  chest: { label: 'Chest', muscles: ['chest'], patterns: ['push_h', 'push_h', 'chest_fly', 'push_h'] },
  back: { label: 'Back', muscles: ['back'], patterns: ['pull_v', 'pull_h', 'pull_h', 'back_ext', 'pull_v'] },
  shoulders: { label: 'Shoulders', muscles: ['shoulders'], patterns: ['push_v', 'side_delt', 'rear_delt', 'push_v'] },
  arms: { label: 'Arms', muscles: ['biceps', 'triceps'], patterns: ['biceps', 'triceps', 'biceps', 'triceps', 'triceps'] },
  legs: { label: 'Legs', muscles: ['quads', 'hamstrings', 'glutes', 'calves'], patterns: ['squat', 'hinge', 'lunge', 'hamstring', 'quad', 'calf'] },
  glutes: { label: 'Glutes', muscles: ['glutes'], patterns: ['hinge', 'lunge', 'glute_iso', 'squat', 'hinge'] },
  core: { label: 'Core', muscles: ['core'], patterns: ['core', 'core', 'core', 'core'] },
}

/** Keeps parts that work together in the same half of a split week. */
const AREA_ORDER: Area[] = ['chest', 'shoulders', 'arms', 'back', 'core', 'legs', 'glutes']

const musclesIn = (areas: Area[]) => new Set(areas.flatMap((a) => AREAS[a].muscles))

const areaNames = (areas: Area[]) =>
  areas.map((a, i) => (i === 0 ? AREAS[a].label : AREAS[a].label.toLowerCase())).join(', ').replace(/, ([^,]*)$/, ' and $1')

/** One exercise for each part, then a second for each, and so on. */
function takeTurns(areas: Area[]): Turn[] {
  const lists = areas.map((a) => AREAS[a].patterns.map((pattern): Turn => ({ pattern, only: musclesIn([a]) })))
  const longest = Math.max(0, ...lists.map((l) => l.length))
  return Array.from({ length: longest }, (_, i) => lists.flatMap((l) => l[i] ?? [])).flat()
}

export const CHOSEN_DAY_ID = 'chosen'

/** A one-off workout outside the plan. */
export function buildChosenDay(areas: Area[], p: Profile, today: Day): ProgramDay {
  return { id: CHOSEN_DAY_ID, name: areaNames(areas), slots: fill(takeTurns(areas), p, today, new Map()) }
}
