import Dexie, { type Table } from 'dexie'
import type { Food, FoodEntry, Goal, Profile, Program, WeighIn, Workout } from '../domain/types'

/** One-row tables hold their single record under this key. */
const ONLY = 1
type Single<T> = T & { key: typeof ONLY }

class GymDb extends Dexie {
  profile!: Table<Single<Profile>, number>
  program!: Table<Single<Program>, number>
  workouts!: Table<Workout, string>
  weighIns!: Table<WeighIn, string>
  foodLog!: Table<FoodEntry, string>
  foods!: Table<Food, string>
  goals!: Table<Goal, string>

  constructor() {
    super('gymbro')
    this.version(1).stores({
      profile: 'key',
      program: 'key',
      workouts: 'id, startedAt',
      weighIns: 'day',
      foodLog: 'id, day',
      foods: 'id',
      goals: 'id',
    })
  }
}

export const db = new GymDb()

export const only = <T>(value: T): Single<T> => ({ ...value, key: ONLY })
export const newId = () => crypto.randomUUID()
export const ONLY_KEY = ONLY
