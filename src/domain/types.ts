export type Sex = 'male' | 'female'
export type Level = 'beginner' | 'intermediate' | 'advanced'
export type Focus = 'muscle' | 'strength' | 'fat_loss' | 'health'
export type Setup = 'gym' | 'dumbbells' | 'bodyweight'
export type DailyActivity = 'sitting' | 'mixed' | 'on_feet' | 'physical'
export type Joint = 'shoulder' | 'lower_back' | 'knee' | 'wrist'
/** What someone can choose to train, for one day or for the whole plan. */
export type Area = 'full' | 'chest' | 'shoulders' | 'arms' | 'back' | 'core' | 'legs' | 'glutes'
export type SessionLength = 30 | 45 | 60
export type DaysPerWeek = 2 | 3 | 4 | 5 | 6

/** Local calendar day, `YYYY-MM-DD`. */
export type Day = string

export interface Profile {
  name: string
  sex: Sex
  birthDate: Day
  heightCm: number
  level: Level
  focus: Focus
  setup: Setup
  daysPerWeek: DaysPerWeek
  sessionLength: SessionLength
  /** Parts the plan is built around. `['full']` trains everything. */
  areas: Area[]
  activity: DailyActivity
  protect: Joint[]
  /** Kcal added to the formula after the coach compares it with real weigh-ins. */
  calorieAdjustment: number
  /** Last change to the target. Older weigh-ins say nothing about it. */
  calorieAdjustedOn: Day | null
}

export type Muscle =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'

export interface Prescription {
  sets: number
  min: number
  max: number
  restSec: number
}

export interface Slot extends Prescription {
  exerciseId: string
}

export interface ProgramDay {
  id: string
  name: string
  slots: Slot[]
}

export interface Program {
  name: string
  why: string[]
  days: ProgramDay[]
  createdAt: number
  /** Which set of exercises it was built from. Missing in plans from before this was saved. */
  revision?: number
}

export interface LoggedSet {
  kg: number
  /** Repetitions, or seconds for timed exercises. */
  amount: number
  done: boolean
}

export type Effort = 'easy' | 'right' | 'brutal'

export type AdviceKind = 'first_time' | 'add_weight' | 'add_reps' | 'repeat' | 'deload' | 'welcome_back'

export interface Advice {
  kind: AdviceKind
  kg: number
  amount: number
  reason: string
}

export interface Entry {
  slot: Slot
  advice: Advice
  sets: LoggedSet[]
  effort: Effort | null
  /** Left out today. Sets that were already ticked still count. */
  skipped?: true
  /** What the plan has here, when it was replaced for this workout only. */
  plannedId?: string
}

export type WarmUpMachine = 'elliptical' | 'bike' | 'treadmill' | 'march'

/** Easy movement before the first exercise. */
export interface WarmUp {
  machine: WarmUpMachine
  minutes: number
  done: boolean
}

export interface Workout {
  id: string
  programDayId: string
  name: string
  startedAt: number
  /** `null` while the workout is in progress. */
  finishedAt: number | null
  /** Missing in workouts from before the app had warm-ups. */
  warmUp?: WarmUp
  entries: Entry[]
}

export interface WeighIn {
  day: Day
  kg: number
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks'

export interface Nutrients {
  kcal: number
  protein: number
  carbs: number
  fat: number
}

export interface FoodEntry extends Nutrients {
  id: string
  day: Day
  meal: MealSlot
  name: string
  /** `null` when the entry was typed in as plain calories. */
  grams: number | null
  /** The amount as it was entered, such as `3 biscuits`. Missing when that was grams. */
  amount?: string
  addedAt: number
}

/** A way to count a food without scales. */
export interface Unit {
  /** One of it, such as `biscuit` or `teaspoon`. */
  one: string
  /** Zero while nobody knows. */
  grams: number
  /** Whether the weight is a usual one, printed on the label, or worked out by counting the pack. */
  from: 'typical' | 'label' | 'pack'
}

export interface Food {
  id: string
  name: string
  per100: Nutrients
  /** A typical portion, used as the starting amount. */
  portion: { grams: number }
  /** Easiest first. Missing on products saved before there were units. */
  units?: Unit[]
  /** What the whole pack weighs in grams. */
  pack?: number
}

/** A food the user has logged, kept for quick reuse. */
export interface UsedFood extends Food {
  usedAt: number
  lastGrams: number
  /** `g` for grams. Missing on foods saved before there were units. */
  lastUnit?: string
}

export type Goal = { id: string; createdAt: number; by: Day | null } & (
  | { kind: 'body_weight'; startKg: number; targetKg: number }
  | { kind: 'lift'; exerciseId: string; startKg: number; targetKg: number }
  | { kind: 'sessions'; target: number }
)
