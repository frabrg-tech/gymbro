import { ageOn, daysBetween, shiftDay } from './dates'
import type { Day, Focus, Nutrients, Profile, WeighIn } from './types'

export interface Targets extends Nutrients {
  maintenance: number
  why: string
}

const ACTIVITY = { sitting: 1.3, mixed: 1.45, on_feet: 1.6, physical: 1.75 }
/** About 4.5 MET, typical for lifting with rests. */
const LIFTING_KCAL_PER_KG_MIN = 0.075
const PROTEIN_PER_KG: Record<Focus, number> = { muscle: 1.8, strength: 1.8, fat_loss: 2, health: 1.4 }
const FAT_PER_KG = 0.9
const MIN_KCAL = { male: 1500, female: 1200 }

export const ADULT_AGE = 18

export function bmi(kg: number, heightCm: number): number {
  return kg / (heightCm / 100) ** 2
}

const round = (n: number, to: number) => Math.round(n / to) * to

/** Mifflin-St Jeor. */
export function restingKcal(p: Profile, kg: number, today: Day): number {
  return 10 * kg + 6.25 * p.heightCm - 5 * ageOn(p.birthDate, today) + (p.sex === 'male' ? 5 : -161)
}

function surplus(p: Profile, kg: number, today: Day): { share: number; why: string } {
  const index = bmi(kg, p.heightCm)
  if (p.focus === 'fat_loss') {
    if (ageOn(p.birthDate, today) < ADULT_AGE) return { share: 0, why: 'You are under 18, so there is no calorie cut. Eat at maintenance and ask a doctor before you diet.' }
    if (index < 18.5) return { share: 0, why: 'Your weight is already low for your height, so there is no calorie cut. Ask a doctor before you lose weight.' }
    return { share: -0.2, why: '20% below maintenance, which is a pace you can keep without losing much muscle.' }
  }
  if (p.focus === 'muscle') {
    if (index >= 30) return { share: 0, why: 'At maintenance. You have enough stored energy to build muscle without extra food.' }
    return p.level === 'beginner' ? { share: 0.1, why: '10% above maintenance, because beginners build muscle fastest.' } : { share: 0.06, why: '6% above maintenance, to gain muscle with little fat.' }
  }
  if (p.focus === 'strength') return { share: index >= 30 ? 0 : 0.05, why: 'At or just above maintenance, to fuel heavy sessions.' }
  return { share: 0, why: 'At maintenance, which keeps your weight steady.' }
}

export function targets(p: Profile, kg: number, today: Day): Targets {
  const resting = restingKcal(p, kg, today)
  const lifting = (LIFTING_KCAL_PER_KG_MIN * kg * p.sessionLength * p.daysPerWeek) / 7
  const maintenance = resting * ACTIVITY[p.activity] + lifting
  const { share, why } = surplus(p, kg, today)
  // Someone who should not be losing weight keeps no reduction from an earlier cut.
  const adjustment = p.focus === 'fat_loss' && share === 0 ? Math.max(0, p.calorieAdjustment) : p.calorieAdjustment
  const wanted = maintenance * (1 + share) + adjustment
  const lowest = Math.max(resting, MIN_KCAL[p.sex])
  const kcal = round(Math.max(wanted, lowest), 10)

  // Protein and fat follow lean size, so very high body weights are capped.
  const reference = Math.min(kg, 27 * (p.heightCm / 100) ** 2)
  const protein = round(PROTEIN_PER_KG[p.focus] * reference, 5)
  const fat = round(FAT_PER_KG * reference, 5)
  const carbs = Math.max(0, round((kcal - protein * 4 - fat * 9) / 4, 5))
  return { kcal, protein, carbs, fat, maintenance: round(maintenance, 10), why: share < 0 && wanted < lowest ? 'This is the lowest amount GymBro suggests for you. To lose weight faster, move more instead of eating less.' : why }
}

export function total(items: Nutrients[]): Nutrients {
  return items.reduce<Nutrients>((s, i) => ({ kcal: s.kcal + i.kcal, protein: s.protein + i.protein, carbs: s.carbs + i.carbs, fat: s.fat + i.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 })
}

export function scale(per100: Nutrients, grams: number): Nutrients {
  const f = grams / 100
  const r1 = (n: number) => Math.round(n * f * 10) / 10
  return { kcal: Math.round(per100.kcal * f), protein: r1(per100.protein), carbs: r1(per100.carbs), fat: r1(per100.fat) }
}

const TREND_DAYS = 28
const MIN_WEIGH_INS = 4
const MIN_SPAN_DAYS = 12

/** Kg per week from a straight-line fit, or `null` when there is too little data to trust. */
export function weeklyRate(weighIns: WeighIn[], today: Day): number | null {
  const from = shiftDay(today, -TREND_DAYS)
  const points = weighIns.filter((w) => w.day >= from && w.day <= today).map((w) => ({ x: daysBetween(from, w.day), y: w.kg }))
  if (points.length < MIN_WEIGH_INS) return null
  const xs = points.map((p) => p.x)
  if (Math.max(...xs) - Math.min(...xs) < MIN_SPAN_DAYS) return null
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length
  const my = points.reduce((a, p) => a + p.y, 0) / points.length
  const slope = points.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0)
  return slope * 7
}

/** Healthy weekly change as a share of body weight. */
const PACE: Record<Focus, [number, number]> = {
  fat_loss: [-0.01, -0.0025],
  muscle: [0.0005, 0.005],
  strength: [-0.001, 0.004],
  health: [-0.003, 0.003],
}
const ADJUST_KCAL = 150
const ADJUST_EVERY_DAYS = 14

export interface CalorieChange {
  delta: number
  rate: number
  reason: string
}

export function calorieCheck(p: Profile, weighIns: WeighIn[], kg: number, today: Day): CalorieChange | null {
  if (p.calorieAdjustedOn && daysBetween(p.calorieAdjustedOn, today) < ADJUST_EVERY_DAYS) return null
  const since = p.calorieAdjustedOn
  const rate = weeklyRate(since ? weighIns.filter((w) => w.day >= since) : weighIns, today)
  if (rate === null) return null
  const steady = (p.focus === 'fat_loss' || p.focus === 'muscle') && surplus(p, kg, today).share === 0
  const [low, high] = PACE[steady ? 'health' : p.focus]
  const share = rate / kg
  const delta = share < low ? ADJUST_KCAL : share > high ? -ADJUST_KCAL : 0
  if (delta === 0) return null
  if (delta < 0 && (ageOn(p.birthDate, today) < ADULT_AGE || bmi(kg, p.heightCm) < 18.5)) return null
  const after = targets({ ...p, calorieAdjustment: p.calorieAdjustment + delta }, kg, today)
  if (after.kcal === targets(p, kg, today).kcal) return null
  const pace = `${rate > 0 ? '+' : '−'}${Math.abs(rate).toFixed(1)} kg a week`
  const reason = delta > 0 ? `Your weight is moving at ${pace}, lower than your goal needs.` : `Your weight is moving at ${pace}, higher than your goal needs.`
  return { delta, rate, reason }
}
