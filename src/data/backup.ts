import { toDay } from '../domain/dates'
import { refreshProgram } from '../domain/program'
import type { Profile, Program } from '../domain/types'
import { db, upToDate } from './db'

const FORMAT = 'gymbro-backup'
const VERSION = 1

interface Backup {
  format: typeof FORMAT
  version: typeof VERSION
  exportedAt: string
  tables: Record<string, unknown[]>
}

export async function exportBackup(): Promise<File> {
  const tables = Object.fromEntries(await Promise.all(db.tables.map(async (t) => [t.name, await t.toArray()] as const)))
  const backup: Backup = { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), tables }
  return new File([JSON.stringify(backup)], `gymbro-${toDay(Date.now())}.json`, { type: 'application/json' })
}

function parse(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('This file is not a GymBro backup.')
  }
  const b = data as Partial<Backup> | null
  if (b?.format !== FORMAT || typeof b.tables !== 'object' || b.tables === null) throw new Error('This file is not a GymBro backup.')
  if (b.version !== VERSION) throw new Error('This backup comes from a different version of GymBro.')
  for (const t of db.tables) if (!Array.isArray(b.tables[t.name])) throw new Error(`This backup is incomplete: "${t.name}" is missing.`)
  if (b.tables.profile?.length !== 1 || b.tables.program?.length !== 1) throw new Error('This backup has no profile in it.')
  return b as Backup
}

/** Replaces everything. A failure part-way leaves the current data untouched. */
export async function importBackup(text: string): Promise<void> {
  const { tables } = parse(text)
  const profiles = (tables.profile as Profile[]).map(upToDate)
  tables.profile = profiles
  tables.program = (tables.program as Program[]).map((p) => refreshProgram(p, profiles[0]!, toDay(Date.now())))
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear()
      await t.bulkAdd(tables[t.name]!)
    }
  })
}

export async function eraseEverything(): Promise<void> {
  await db.transaction('rw', db.tables, () => Promise.all(db.tables.map((t) => t.clear())))
}
