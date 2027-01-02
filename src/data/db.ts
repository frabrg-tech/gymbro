import Dexie, { type Table } from 'dexie'
import { toDay } from '../domain/dates'
import { refreshProgram } from '../domain/program'
import type { FoodEntry, Goal, Profile, Program, UsedFood, WeighIn, Workout } from '../domain/types'

/** One-row tables hold their single record under this key. */
const ONLY = 1
type Single<T> = T & { key: typeof ONLY }

/** Fills in what profiles saved by the first version did not have. */
export const upToDate = (p: Profile): Profile => ({ ...p, areas: p.areas ?? ['full'] })

class GymDb extends Dexie {
  profile!: Table<Single<Profile>, number>
  program!: Table<Single<Program>, number>
  workouts!: Table<Workout, string>
  weighIns!: Table<WeighIn, string>
  foodLog!: Table<FoodEntry, string>
  foods!: Table<UsedFood, string>
  goals!: Table<Goal, string>

  constructor() {
    super('gymbro')
    this.version(1).stores({
      profile: 'key',
      program: 'key',
      workouts: 'id, startedAt',
      weighIns: 'day',
      foodLog: 'id, day',
      foods: 'id, usedAt',
      goals: 'id',
    })
    this.version(2).upgrade((tx) => tx.table('profile').toCollection().modify((p, row) => { row.value = upToDate(p) }))
    this.version(3).upgrade(async (tx) => {
      const profile = await tx.table<Single<Profile>>('profile').get(ONLY)
      if (profile) await tx.table<Single<Program>>('program').toCollection().modify((p, row) => { row.value = { ...refreshProgram(p, profile, toDay(Date.now())), key: ONLY } })
    })
  }
}

export const db = new GymDb()

export const only = <T>(value: T): Single<T> => ({ ...value, key: ONLY })
export const newId = () => crypto.randomUUID()
export const ONLY_KEY = ONLY
