import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext } from 'react'
import type { Goal, Profile, Program, WeighIn, Workout } from '../domain/types'
import { db, ONLY_KEY } from './db'

export interface AppData {
  profile: Profile
  program: Program
  /** Oldest first. */
  finished: Workout[]
  inProgress: Workout | null
  /** Oldest first, never empty. */
  weighIns: WeighIn[]
  bodyKg: number
  goals: Goal[]
}

/** `undefined` while loading, `null` before setup. */
export function useLoadAppData(): AppData | null | undefined {
  return useLiveQuery(async () => {
    const [profile, program, workouts, weighIns, goals] = await Promise.all([db.profile.get(ONLY_KEY), db.program.get(ONLY_KEY), db.workouts.orderBy('startedAt').toArray(), db.weighIns.orderBy('day').toArray(), db.goals.toArray()])
    const latest = weighIns.at(-1)
    if (!profile || !program || !latest) return null
    return {
      profile,
      program,
      finished: workouts.filter((w) => w.finishedAt !== null),
      inProgress: workouts.find((w) => w.finishedAt === null) ?? null,
      weighIns,
      bodyKg: latest.kg,
      goals: goals.sort((a, b) => a.createdAt - b.createdAt),
    }
  })
}

const Context = createContext<AppData | null>(null)
export const AppDataProvider = Context.Provider

/** `null` during setup, when there is no saved data yet. */
export const useAppIfReady = (): AppData | null => useContext(Context)

export function useApp(): AppData {
  const data = useContext(Context)
  if (!data) throw new Error('useApp needs AppDataProvider')
  return data
}
