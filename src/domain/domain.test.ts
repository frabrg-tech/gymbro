import { describe, expect, it } from 'vitest'
import { ageOn, shiftDay, weekStart } from './dates'
import { exercise, EXERCISES } from './exercises'
import { calorieCheck, restingKcal, targets, weeklyRate } from './nutrition'
import { alternatives, AREAS, buildChosenDay, buildProgram, estimateMinutes, nextDay, refreshProgram } from './program'
import { advise, platesPerSide, startingKg, warmUp } from './progression'
import { goalProgress, oneRepMax, recordsIn, weekStreak, weeklySets } from './stats'
import { planWarmUp, warmUpChoices } from './warmUp'
import type { Area, Effort, Joint, Profile, Program, Slot, WeighIn, Workout } from './types'

const TODAY = '2027-03-10'
const NOW = new Date('2027-03-10T18:00:00').getTime()
const DAY = 86_400_000

const person = (over: Partial<Profile> = {}): Profile => ({
  name: 'Sam', sex: 'male', birthDate: '1995-06-15', heightCm: 178, level: 'beginner', focus: 'muscle', setup: 'gym',
  daysPerWeek: 3, sessionLength: 60, areas: ['full'], activity: 'sitting', protect: [], calorieAdjustment: 0, calorieAdjustedOn: null, ...over,
})

const press: Slot = { exerciseId: 'dumbbell-bench', sets: 3, min: 8, max: 12, restSec: 120 }

function session(daysAgo: number, kg: number, amounts: number[], effort: Effort | null = null, slot: Slot = press): Workout {
  const at = NOW - daysAgo * DAY
  return {
    id: `w${daysAgo}`, programDayId: 'full-a', name: 'Full body A', startedAt: at, finishedAt: at + 3_600_000,
    entries: [{ slot, effort, advice: { kind: 'repeat', kg, amount: slot.min, reason: '' }, sets: amounts.map((amount) => ({ kg, amount, done: true })) }],
  }
}

describe('program', () => {
  const joints: Joint[][] = [[], ['knee'], ['shoulder'], ['lower_back'], ['wrist'], ['knee', 'shoulder', 'lower_back', 'wrist']]

  it('gives every kind of person a full, safe plan that fits their time', () => {
    const problems: string[] = []
    for (const level of ['beginner', 'intermediate', 'advanced'] as const)
      for (const focus of ['muscle', 'strength', 'fat_loss', 'health'] as const)
        for (const setup of ['gym', 'dumbbells', 'bodyweight'] as const)
          for (const daysPerWeek of [2, 3, 4, 5, 6] as const)
            for (const sessionLength of [30, 45, 60] as const)
              for (const protect of joints)
                for (const birthDate of ['2011-01-01', '1995-01-01', '1960-01-01']) {
                  const p = person({ level, focus, setup, daysPerWeek, sessionLength, protect, birthDate })
                  const program = buildProgram(p, NOW, TODAY)
                  const report = (rule: string, ok: boolean) => ok || problems.push(`${rule}: ${JSON.stringify(p)}`)
                  report('unique days', new Set(program.days.map((d) => d.id)).size === program.days.length)
                  for (const { slots } of program.days) {
                    const picks = slots.map((s) => exercise(s.exerciseId))
                    report('enough exercises', picks.length >= 3)
                    report('no repeats in a day', new Set(picks).size === picks.length)
                    report('fits the time', picks.length === 3 || estimateMinutes(slots) <= sessionLength + 3)
                    report('equipment', picks.every((e) => e.setups.includes(setup)))
                    report('protected joints', picks.every((e) => !e.stresses.some((j) => protect.includes(j))))
                    report('beginner friendly', level !== 'beginner' || picks.every((e) => e.beginnerFriendly))
                  }
                }
    expect(problems.slice(0, 5)).toEqual([])
  })

  it('caps beginners at four lifting days and says why', () => {
    const program = buildProgram(person({ daysPerWeek: 6 }), NOW, TODAY)
    expect(program.days).toHaveLength(4)
    expect(program.why.join(' ')).toContain('You offered 6 days')
  })

  it('rotates through the days, wraps around, and ignores workouts outside the plan', () => {
    const program = buildProgram(person(), NOW, TODAY)
    const after = (...ids: string[]) => nextDay(program, ids.map((programDayId, i) => ({ ...session(20 - i, 10, [10]), programDayId }))).id
    expect(after()).toBe('full-a')
    expect(after('full-a')).toBe('full-b')
    expect(after('full-c')).toBe('full-a')
    expect(after('full-a', 'chosen')).toBe('full-b')
    expect(after('a-day-that-no-longer-exists')).toBe('full-a')
  })

  it('builds a safe workout for any body part, for every kind of person', () => {
    const problems: string[] = []
    const areas = Object.keys(AREAS) as Area[]
    for (const area of areas)
      for (const level of ['beginner', 'intermediate', 'advanced'] as const)
        for (const setup of ['gym', 'dumbbells', 'bodyweight'] as const)
          for (const sessionLength of [30, 45, 60] as const)
            for (const protect of joints) {
              const p = person({ level, setup, sessionLength, protect })
              const { slots } = buildChosenDay([area], p, TODAY)
              const picks = slots.map((s) => exercise(s.exerciseId))
              const report = (rule: string, ok: boolean) => ok || problems.push(`${rule}: ${area} ${level} ${setup} ${sessionLength} ${protect} -> ${picks.map((e) => e.id)}`)
              report('enough exercises', picks.length >= 2)
              report('no repeats', new Set(picks).size === picks.length)
              report('fits the time', picks.length <= 3 || estimateMinutes(slots) <= sessionLength + 3)
              report('trains the area', picks.every((e) => e.muscles.some((m) => AREAS[area].muscles.includes(m))))
              report('starts with the area', AREAS[area].muscles.includes(picks[0]!.muscles[0]!) || setup === 'bodyweight')
              report('suits the person', picks.every((e) => e.setups.includes(setup) && !e.stresses.some((j) => protect.includes(j)) && (level !== 'beginner' || e.beginnerFriendly)))
            }
    expect(problems.slice(0, 12)).toEqual([])
  })

  it('builds a whole week around any body parts, with rest for each muscle', () => {
    const problems: string[] = []
    const parts = (Object.keys(AREAS) as Area[]).filter((a) => a !== 'full')
    const choices = Array.from({ length: 2 ** parts.length - 1 }, (_, i) => parts.filter((_, bit) => (i + 1) & (1 << bit)))
    for (const areas of choices)
      for (const daysPerWeek of [2, 3, 4, 5, 6] as const)
        for (const level of ['beginner', 'advanced'] as const)
          for (const setup of ['gym', 'dumbbells', 'bodyweight'] as const)
            for (const sessionLength of [30, 60] as const)
              for (const protect of [joints[0]!, joints.at(-1)!]) {
                const p = person({ areas, daysPerWeek, level, setup, sessionLength, protect })
                const { days, why } = buildProgram(p, NOW, TODAY)
                const report = (rule: string, ok: boolean) => ok || problems.push(`${rule}: ${areas} ${daysPerWeek}d ${level} ${setup} ${sessionLength} ${protect}`)
                const main = days.map((d) => d.slots.map((s) => exercise(s.exerciseId).muscles[0]!))
                const wanted = areas.flatMap((a) => AREAS[a].muscles)
                report('unique days', new Set(days.map((d) => d.id)).size === days.length)
                report('enough exercises', days.every((d) => d.slots.length >= 2))
                report('only the chosen parts', days.every((d) => d.slots.every((s) => exercise(s.exerciseId).muscles.some((m) => wanted.includes(m)))))
                report('fits the time', days.every((d) => d.slots.length <= 3 || estimateMinutes(d.slots) <= sessionLength + 3))
                const covered = areas.every((a) => main.flat().some((m) => AREAS[a].muscles.includes(m)))
                report('says when a part is missing', covered !== why.some((w) => w.startsWith('There is no main exercise')))
                if (setup === 'gym' && !protect.length && areas.length <= main.flat().length) report('every part is trained', covered)
                if (days.length > 3 && setup === 'gym' && !protect.length) report('no main muscle two days in a row', main.every((d, i) => i === 0 || !d.some((m) => main[i - 1]!.includes(m))))
              }
    expect(problems.length, problems.slice(0, 10).join('\n')).toBe(0)
  })

  it('names body-part plans and limits how often one part is trained', () => {
    const legs = buildProgram(person({ areas: ['legs'], daysPerWeek: 5 }), NOW, TODAY)
    expect(legs.name).toBe('Legs, three times a week')
    expect(legs.days.map((d) => d.name)).toEqual(['Legs A', 'Legs B', 'Legs C'])
    expect(legs.why.join(' ')).toContain('You offered 5 days')
    const both = buildProgram(person({ areas: ['legs', 'chest'], daysPerWeek: 4 }), NOW, TODAY)
    expect(both.days.map((d) => d.name)).toEqual(['Chest A', 'Legs A', 'Chest B', 'Legs B'])
  })

  it('shares a short session between the areas chosen', () => {
    const day = buildChosenDay(['chest', 'glutes'], person({ sessionLength: 30 }), TODAY)
    expect(day.name).toBe('Chest and glutes')
    const main = day.slots.map((s) => exercise(s.exerciseId).muscles[0])
    expect(main).toContain('chest')
    expect(main).toContain('glutes')
  })

  it('uses the equipment people have instead of unloaded stand-ins', () => {
    const ids = (p: Profile) => buildProgram(p, NOW, TODAY).days.flatMap((d) => d.slots.map((s) => s.exerciseId))
    expect(ids(person())).not.toContain('step-up')
    expect(ids(person())).not.toContain('glute-bridge')
    expect(ids(person({ protect: ['knee'] }))).toContain('single-leg-press')
    expect(ids(person({ protect: ['knee'], setup: 'dumbbells' }))).toContain('step-up')
  })

  it('keeps exercises without equipment out of the gym, except plank and dead bug', () => {
    const unloaded = EXERCISES.filter((e) => e.load === 'bodyweight' && e.setups.includes('gym')).map((e) => e.id)
    expect(unloaded.sort()).toEqual(['dead-bug', 'knee-raise', 'plank', 'pull-up'])
    for (const level of ['beginner', 'advanced'] as const)
      for (const daysPerWeek of [2, 3, 4, 5, 6] as const) {
        const ids = buildProgram(person({ level, daysPerWeek }), NOW, TODAY).days.flatMap((d) => d.slots.map((s) => s.exerciseId))
        expect(ids).not.toContain('plank')
        expect(ids).not.toContain('dead-bug')
      }
  })

  describe('a plan saved before the machines were added', () => {
    const slot = (exerciseId: string): Slot => ({ exerciseId, sets: 2, min: 8, max: 20, restSec: 75 })
    const ids = (p: Program) => p.days.map((d) => d.slots.map((s) => s.exerciseId))
    const saved: Program = { name: 'Mine', why: [], createdAt: 1, days: [
      { id: 'full-a', name: 'Full body A', slots: ['leg-press', 'machine-chest-press', 'plank', 'calf-raise'].map(slot) },
      { id: 'full-b', name: 'Full body B', slots: ['romanian-deadlift', 'dead-bug', 'calf-raise', 'plank'].map(slot) },
    ] }

    it('gets machines in the same places and keeps everything else', () => {
      const next = refreshProgram(saved, person(), TODAY)
      expect(ids(next)).toEqual([
        ['leg-press', 'machine-chest-press', 'ab-crunch-machine', 'machine-calf-raise'],
        ['romanian-deadlift', 'cable-crunch', 'leg-press-calf-raise', 'knee-raise'],
      ])
      expect(next.days[0]!.slots[0]).toBe(saved.days[0]!.slots[0])
      expect(next.days[0]!.slots[3]).toMatchObject({ min: 10, max: 15 })
      expect(next).toMatchObject({ name: 'Mine', createdAt: 1 })
    })

    it('is changed only once, so a plank chosen later stays', () => {
      const next = refreshProgram(saved, person(), TODAY)
      next.days[0]!.slots[2] = slot('plank')
      expect(refreshProgram(next, person(), TODAY)).toBe(next)
      const fresh = buildProgram(person(), NOW, TODAY)
      expect(refreshProgram(fresh, person(), TODAY)).toBe(fresh)
    })

    it('stays the same for people without a gym, and respects protected joints', () => {
      for (const setup of ['dumbbells', 'bodyweight'] as const) expect(ids(refreshProgram(saved, person({ setup }), TODAY))).toEqual(ids(saved))
      const careful = refreshProgram(saved, person({ protect: ['lower_back', 'shoulder', 'knee', 'wrist'] }), TODAY)
      expect(ids(careful)).toEqual([['leg-press', 'machine-chest-press', 'plank', 'machine-calf-raise'], ['romanian-deadlift', 'dead-bug', 'leg-press-calf-raise', 'plank']])
    })
  })

  it('starts every workout with a warm-up and remembers the machine', () => {
    expect(planWarmUp('gym', [])).toEqual({ machine: 'elliptical', minutes: 5, done: false })
    const used = (machine: 'bike' | 'treadmill', done: boolean): Workout => ({ ...session(1, 10, [10]), warmUp: { machine, minutes: 5, done } })
    expect(planWarmUp('gym', [used('bike', true), session(0, 10, [10])]).machine).toBe('bike')
    expect(planWarmUp('gym', [used('bike', true), used('treadmill', false)]).machine).toBe('bike')
    expect(planWarmUp('bodyweight', [used('bike', true)]).machine).toBe('march')
    expect(warmUpChoices('dumbbells')).toEqual(['march'])
  })

  it('offers swaps that respect protected joints', () => {
    const swaps = alternatives('goblet-squat', person({ protect: ['knee'] }), [])
    expect(swaps.map((e) => e.id)).toContain('leg-press')
    expect(swaps.every((e) => !e.stresses.includes('knee'))).toBe(true)
  })

  it('has another gym exercise for every one it can plan, and puts those without a machine last', () => {
    const gym = EXERCISES.filter((e) => e.setups.includes('gym'))
    const few = gym.filter((e) => alternatives(e.id, person(), []).filter((x) => x.setups.includes('gym')).length < 2)
    expect(few.map((e) => e.id)).toEqual([])
    expect(alternatives('machine-calf-raise', person(), []).map((e) => e.id)).toEqual(['leg-press-calf-raise', 'seated-calf-raise', 'dumbbell-calf-raise', 'calf-raise'])
  })
})

describe('progression', () => {
  const next = (history: Workout[], slot = press) => advise(slot, history, person(), 75, NOW)

  it('starts from body weight, sex, level and age', () => {
    const row = exercise('cable-row')
    const base = startingKg(row, person(), 80, NOW)
    expect(base).toBe(25)
    expect(startingKg(row, person({ sex: 'female' }), 80, NOW)).toBeLessThan(base)
    expect(startingKg(row, person({ level: 'advanced' }), 80, NOW)).toBeGreaterThan(base)
    expect(startingKg(row, person({ birthDate: '1955-01-01' }), 80, NOW)).toBeLessThan(base)
    expect(next([]).kind).toBe('first_time')
  })

  it('adds a rep while inside the range', () => {
    expect(next([session(3, 10, [10, 9, 9])])).toMatchObject({ kind: 'add_reps', kg: 10, amount: 10 })
  })

  it('adds weight and restarts the range when every set is full', () => {
    expect(next([session(3, 10, [12, 12, 12])])).toMatchObject({ kind: 'add_weight', kg: 12, amount: 8 })
  })

  it('does not add weight when a set was skipped or done lighter', () => {
    expect(next([session(3, 10, [12, 12])])).toMatchObject({ kind: 'repeat', kg: 10 })
  })

  it('listens to how the lift felt', () => {
    expect(next([session(3, 10, [9, 9, 9], 'easy')])).toMatchObject({ kind: 'add_weight', kg: 12 })
    expect(next([session(3, 10, [12, 12, 12], 'easy')])).toMatchObject({ kind: 'add_weight', kg: 14 })
    expect(next([session(3, 10, [12, 12, 12], 'brutal')])).toMatchObject({ kind: 'repeat', kg: 10 })
  })

  it('repeats after one bad day and backs off after two', () => {
    expect(next([session(3, 20, [8, 7, 6])])).toMatchObject({ kind: 'repeat', kg: 20 })
    expect(next([session(3, 20, [8, 7, 6]), session(6, 20, [8, 7, 7])])).toMatchObject({ kind: 'deload', kg: 18 })
  })

  it('keeps progressing when an exercise only comes round once a month', () => {
    const other: Slot = { exerciseId: 'cable-row', sets: 3, min: 8, max: 12, restSec: 120 }
    const history = [session(28, 20, [12, 12, 12]), session(7, 25, [10, 10, 10], null, other)]
    expect(next(history)).toMatchObject({ kind: 'add_weight', kg: 22 })
    expect(next([session(90, 20, [12, 12, 12]), history[1]!])).toMatchObject({ kind: 'welcome_back', kg: 18 })
  })

  it('follows a weight that was lowered during the exercise', () => {
    const w = session(3, 20, [8, 10, 10])
    w.entries[0]!.sets[1]!.kg = w.entries[0]!.sets[2]!.kg = 16
    expect(next([w])).toMatchObject({ kind: 'add_reps', kg: 16, amount: 11 })
  })

  it('resets the weight, not the blame, when the rep range changes', () => {
    const heavy: Slot = { exerciseId: 'back-squat', sets: 3, min: 6, max: 8, restSec: 150 }
    const advice = next([session(3, 50, [7, 7, 7], null, heavy), session(6, 50, [6, 6, 6], null, heavy)], { ...heavy, min: 8, max: 12 })
    expect(advice).toMatchObject({ kg: 45, amount: 8 })
    expect(advice.reason).toContain('Your plan now uses 8 to 12 reps')
  })

  it('does not lower unloaded reps after a hard or cut-short session', () => {
    const pushUp: Slot = { exerciseId: 'push-up', sets: 3, min: 8, max: 20, restSec: 75 }
    expect(next([session(2, 0, [27, 27, 27], 'brutal', pushUp)], pushUp).amount).toBe(27)
    expect(next([session(2, 0, [27, 27], null, pushUp)], pushUp).amount).toBe(27)
  })

  it('starts lighter after a break', () => {
    expect(next([session(30, 20, [12, 12, 12])])).toMatchObject({ kind: 'welcome_back', kg: 18, amount: 8 })
    expect(next([session(90, 20, [12, 12, 12])])).toMatchObject({ kind: 'welcome_back', kg: 16 })
  })

  it('progresses unloaded exercises by reps or seconds', () => {
    const plank: Slot = { exerciseId: 'plank', sets: 2, min: 20, max: 60, restSec: 60 }
    expect(next([session(2, 0, [30, 30], null, plank)], plank)).toMatchObject({ kind: 'add_reps', kg: 0, amount: 35 })
    const pushUp: Slot = { exerciseId: 'push-up', sets: 3, min: 8, max: 20, restSec: 75 }
    expect(next([session(2, 0, [5, 5, 4], null, pushUp)], pushUp)).toMatchObject({ kind: 'repeat', kg: 0, amount: 5 })
  })

  it('loads the bar and warms up sensibly', () => {
    expect(platesPerSide(20)).toEqual([])
    expect(platesPerSide(62.5)).toEqual([20, 1.25])
    expect(platesPerSide(100)).toEqual([25, 15])
    expect(warmUp(exercise('back-squat'), 60)).toEqual([{ kg: 30, reps: 8 }, { kg: 45, reps: 4 }])
    expect(warmUp(exercise('dumbbell-curl'), 6)).toEqual([])
  })
})

describe('nutrition', () => {
  const trend = (perWeek: number, start = 80): WeighIn[] => [21, 17, 14, 10, 7, 3, 0].map((ago) => ({ day: shiftDay(TODAY, -ago), kg: start + (perWeek * (21 - ago)) / 7 }))

  it('matches the Mifflin-St Jeor formula', () => {
    expect(restingKcal(person(), 80, TODAY)).toBe(10 * 80 + 6.25 * 178 - 5 * 31 + 5)
  })

  it('cuts for fat loss, adds for muscle, and macros add up', () => {
    const cut = targets(person({ focus: 'fat_loss' }), 80, TODAY)
    const bulk = targets(person(), 80, TODAY)
    expect(cut.kcal).toBeLessThan(cut.maintenance)
    expect(bulk.kcal).toBeGreaterThan(bulk.maintenance)
    for (const t of [cut, bulk]) expect(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal)).toBeLessThan(40)
  })

  it('never cuts calories for minors or people who are underweight', () => {
    for (const [p, kg] of [[person({ focus: 'fat_loss', birthDate: '2011-01-01' }), 70], [person({ focus: 'fat_loss' }), 55]] as const) {
      const t = targets(p, kg, TODAY)
      expect(t.kcal).toBeGreaterThanOrEqual(t.maintenance)
      expect(calorieCheck(p, trend(1, kg), kg, TODAY)?.delta ?? 0).toBeGreaterThanOrEqual(0)
    }
  })

  it('needs enough weigh-ins before it trusts a trend', () => {
    expect(weeklyRate([{ day: TODAY, kg: 80 }], TODAY)).toBeNull()
    expect(weeklyRate(trend(-0.5), TODAY)).toBeCloseTo(-0.5)
  })

  it('corrects calories when the scale disagrees with the plan', () => {
    const p = person({ focus: 'fat_loss' })
    expect(calorieCheck(p, trend(-0.5), 80, TODAY)).toBeNull()
    expect(calorieCheck(p, trend(0), 80, TODAY)?.delta).toBe(-150)
    expect(calorieCheck(p, trend(-1.5), 80, TODAY)?.delta).toBe(150)
    expect(calorieCheck({ ...p, calorieAdjustedOn: shiftDay(TODAY, -5) }, trend(0), 80, TODAY)).toBeNull()
  })
})

describe('nutrition corrections', () => {
  const weighed = (from: number, to: number, perWeek: number, start: number): WeighIn[] => {
    const out: WeighIn[] = []
    for (let ago = from; ago >= to; ago -= 2) out.push({ day: shiftDay(TODAY, -ago), kg: start + (perWeek * (from - ago)) / 7 })
    return out
  }

  it('does not push food on someone who is meant to hold their weight', () => {
    expect(calorieCheck(person({ heightCm: 175 }), weighed(26, 0, 0, 110), 110, TODAY)).toBeNull()
  })

  it('drops an old cut once someone becomes underweight', () => {
    const t = targets(person({ sex: 'female', heightCm: 165, focus: 'fat_loss', calorieAdjustment: -300 }), 50, TODAY)
    expect(t.kcal).toBe(t.maintenance)
  })

  it('says so when the safe minimum replaces the planned cut', () => {
    const t = targets(person({ sex: 'female', heightCm: 150, birthDate: '1955-01-01', focus: 'fat_loss', daysPerWeek: 2, sessionLength: 30 }), 45, TODAY)
    expect(t.kcal).toBe(1200)
    expect(t.why).toContain('lowest amount')
  })

  it('judges a change only by weigh-ins made after it', () => {
    const p = person({ focus: 'fat_loss', calorieAdjustedOn: shiftDay(TODAY, -14) })
    const flatThenLosing = [...weighed(28, 16, 0, 85), ...weighed(14, 0, -0.3, 85)]
    expect(calorieCheck(p, flatThenLosing, 84.4, TODAY)).toBeNull()
  })
})

describe('stats', () => {
  it('estimates one-rep max only where it is reliable', () => {
    expect(oneRepMax(100, 1)).toBe(100)
    expect(oneRepMax(60, 10)).toBe(80)
    expect(oneRepMax(20, 25)).toBeNull()
  })

  it('finds records against earlier sessions only', () => {
    const first = session(7, 10, [10, 10, 10])
    expect(recordsIn(first, [])).toEqual([])
    expect(recordsIn(session(3, 12, [8, 8, 8]), [first])).toMatchObject([{ before: { kg: 10 }, now: { kg: 12, amount: 8 } }])
    expect(recordsIn(session(3, 10, [10, 9, 9]), [first])).toEqual([])
  })

  it('counts helpers as half sets', () => {
    const sets = weeklySets([session(2, 10, [10, 10, 10])], TODAY)
    expect(sets.find((s) => s.muscle === 'chest')?.sets).toBe(3)
    expect(sets.find((s) => s.muscle === 'triceps')?.sets).toBe(1.5)
  })

  it('keeps a streak alive while the current week is unfinished', () => {
    const weeks = [1, 7, 8, 14, 15].map((d) => session(d, 10, [10]))
    expect(weekStreak(weeks, 2, TODAY)).toBe(2)
  })

  it('measures goals in both directions', () => {
    const base = { id: 'g', createdAt: NOW - 30 * DAY, by: null }
    const lose = goalProgress({ ...base, kind: 'body_weight', startKg: 80, targetKg: 75 }, [], [{ day: TODAY, kg: 77.5 }], TODAY)
    expect(lose).toMatchObject({ ratio: 0.5, reached: false })
    const lift = goalProgress({ ...base, kind: 'lift', exerciseId: 'dumbbell-bench', startKg: 10, targetKg: 20 }, [session(1, 20, [8, 8, 8])], [], TODAY)
    expect(lift).toMatchObject({ ratio: 1, reached: true })
    expect(goalProgress({ ...base, kind: 'sessions', target: 4 }, [session(1, 10, [8])], [], TODAY).ratio).toBe(0.25)
  })
})

describe('dates', () => {
  it('handles birthdays, weeks and daylight saving', () => {
    expect(ageOn('1995-03-11', TODAY)).toBe(31)
    expect(ageOn('1995-03-10', TODAY)).toBe(32)
    expect(weekStart('2027-03-14')).toBe('2027-03-08')
    expect(shiftDay('2027-03-27', 2)).toBe('2027-03-29')
  })
})
