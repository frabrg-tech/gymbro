import { useState, type ChangeEvent, type FormEvent } from 'react'
import { saveProfile } from '../data/actions'
import { eraseEverything, exportBackup, importBackup } from '../data/backup'
import { useApp } from '../data/useAppData'
import { targets } from '../domain/nutrition'
import { num } from '../ui/format'
import { go, useToday } from '../ui/hooks'
import { notify, Sheet } from '../ui/kit'
import { AimFields, BodyFields, checkBody, ScheduleFields, toProfile, type Draft, type Problems } from './ProfileFields'

export function You() {
  const { profile, bodyKg } = useApp()
  const today = useToday()
  const [draft, setDraft] = useState<Draft>(profile)
  const [problems, setProblems] = useState<Problems>({})
  const plan = targets(profile, bodyKg, today)
  const set = (change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const found = checkBody(draft, bodyKg, today)
    setProblems(found)
    if (Object.keys(found).length) return window.scrollTo({ top: 0, behavior: 'smooth' })
    // Calorie corrections can be made on other screens while this form is open.
    const { rebuilt } = await saveProfile({ ...toProfile(draft), calorieAdjustment: profile.calorieAdjustment, calorieAdjustedOn: profile.calorieAdjustedOn })
    notify(rebuilt ? 'Saved. Your plan was rebuilt.' : 'Saved')
  }

  return (
    <>
      <header className="page"><h1>You</h1></header>
      <section className="card">
        <h2>{num(plan.kcal)} kcal a day</h2>
        <p>{plan.why}</p>
        <p className="muted">Estimated maintenance: {num(plan.maintenance)} kcal.{profile.calorieAdjustment !== 0 && ` Corrected by ${profile.calorieAdjustment > 0 ? '+' : '−'}${Math.abs(profile.calorieAdjustment)} kcal from your weigh-ins.`}</p>
      </section>
      <form onSubmit={save} noValidate>
        <BodyFields draft={draft} set={set} problems={problems} />
        <AimFields draft={draft} set={set} />
        <ScheduleFields draft={draft} set={set} />
        <p className="muted">If your training or week changes, your plan is rebuilt. Your history stays.</p>
        <button className="primary">Save changes</button>
      </form>
      <DataSection />
      <p className="muted">GymBro gives general guidance, not medical advice. Stop if something hurts, and see a doctor about pain that stays.</p>
    </>
  )
}

function DataSection() {
  const [pending, setPending] = useState<{ kind: 'restore'; text: string } | { kind: 'erase' } | null>(null)
  const [error, setError] = useState<string>()

  const download = async () => {
    const file = await exportBackup()
    const url = URL.createObjectURL(file)
    Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    setError(undefined)
    if (file) setPending({ kind: 'restore', text: await file.text() })
  }
  const confirm = async () => {
    try {
      if (pending?.kind === 'restore') await importBackup(pending.text)
      else await eraseEverything()
      go('')
      notify(pending?.kind === 'restore' ? 'Backup restored' : 'Everything was erased')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The backup could not be restored.')
    }
    setPending(null)
  }

  return (
    <section className="card">
      <h2>Your data</h2>
      <p>Everything is stored only on this device. Save a backup from time to time, and use it to move to another phone.</p>
      <div className="actions">
        <button onClick={download}>Save a backup</button>
        <label className="button">Restore a backup<input type="file" accept="application/json,.json" className="sr-only" onChange={choose} /></label>
        <button className="danger" onClick={() => setPending({ kind: 'erase' })}>Erase everything</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {pending && (
        <Sheet title={pending.kind === 'erase' ? 'Erase everything?' : 'Restore this backup?'} onClose={() => setPending(null)}>
          <p>{pending.kind === 'erase' ? 'Your profile, workouts, food and goals will be deleted from this device. This cannot be undone.' : 'It replaces everything that is in the app now.'}</p>
          <div className="actions">
            <button onClick={() => setPending(null)}>Cancel</button>
            <button className={pending.kind === 'erase' ? 'danger' : 'primary'} onClick={confirm}>{pending.kind === 'erase' ? 'Erase everything' : 'Restore backup'}</button>
          </div>
        </Sheet>
      )}
    </section>
  )
}
