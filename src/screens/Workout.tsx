import { ArrowLeft, Check, Repeat, SkipForward, Trophy } from 'lucide-react'
import { useState } from 'react'
import { deleteWorkout, editWorkout, finishWorkout, replaceExercise } from '../data/actions'
import { useApp } from '../data/useAppData'
import { toDay } from '../domain/dates'
import { exercise, loadLabel, type LoadType } from '../domain/exercises'
import { alternatives, options } from '../domain/program'
import { warmUp } from '../domain/progression'
import { searchExercises } from '../domain/search'
import { recordsIn, volume } from '../domain/stats'
import { warmUpText } from '../domain/warmUp'
import type { Effort, Entry, LoggedSet, Muscle, Workout } from '../domain/types'
import { MUSCLE_LABEL } from '../figures/BodyMap'
import { FigureThumb } from '../figures/Figure'
import { MISTAKES } from '../figures/mistakes'
import { PlateGuide } from '../ui/Bar'
import { clock, kg, longDate, num, plural } from '../ui/format'
import { go, useNow, useWakeLock } from '../ui/hooks'
import { Choice, NumberField, notify, Sheet } from '../ui/kit'
import { Scene } from '../ui/Scene'
import { slotMeaning, slotText, weightText } from './DayPlan'
import { ExerciseArt, HowTo } from './ExerciseInfo'
import { WarmUpCard } from './WarmUp'
import { prepareSound, startTimer, stopTimer } from './RestTimer'

export function WorkoutScreen({ workout }: { workout: Workout }) {
  return workout.finishedAt === null ? <Live workout={workout} /> : <Summary workout={workout} />
}

/** Nothing left to do here today. */
const isDone = (e: Entry) => !!e.skipped || e.sets.every((s) => s.done)

function Live({ workout }: { workout: Workout }) {
  const now = useNow(1000)
  const firstOpen = workout.entries.findIndex((e) => !isDone(e))
  const [open, setOpen] = useState(Math.max(0, firstOpen))
  const [ending, setEnding] = useState(false)
  useWakeLock(true)

  const done = workout.entries.flatMap((e) => e.sets).filter((s) => s.done).length
  const all = workout.entries.flatMap((e) => (e.skipped ? e.sets.filter((s) => s.done) : e.sets)).length
  const complete = done > 0 && done === all

  const finish = async () => {
    stopTimer()
    await finishWorkout(workout.id)
    window.scrollTo(0, 0)
  }
  const discard = async () => {
    stopTimer()
    await deleteWorkout(workout.id)
    go('', { replace: true })
    notify('Workout discarded')
  }

  return (
    <main className="workout">
      <header className="bar-top">
        <a className="icon-button" href="#/" aria-label="Back to Today. Your workout stays open."><ArrowLeft /></a>
        <div><h1>{workout.name}</h1><p className="tnum">{clock(Math.max(0, Math.floor((now - workout.startedAt) / 1000)))}, {done} of {all} sets</p></div>
        <button onClick={() => (complete ? finish() : setEnding(true))} className={complete ? 'primary' : ''}>Finish</button>
      </header>
      {workout.warmUp && <WarmUpCard workout={workout} warmUp={workout.warmUp} started={done > 0} />}
      {workout.entries.map((entry, i) => (
        <EntryCard key={`${i}-${entry.slot.exerciseId}`} workout={workout} index={i} entry={entry} open={i === open} onOpen={() => setOpen(i)} onDone={() => setOpen(workout.entries.findIndex((e, j) => j !== i && !isDone(e)))} />
      ))}
      {complete && <button className="primary" onClick={finish}>Finish workout</button>}
      {ending && (
        <Sheet title={done ? 'Finish now?' : 'No sets logged yet'} onClose={() => setEnding(false)}>
          <p>{done ? `${plural(all - done, 'set')} not ticked. Only ticked sets are saved.` : 'Tick a set when you complete it. If you are not training today, discard this workout.'}</p>
          <div className="actions">
            <button className="danger" onClick={discard}>Discard workout</button>
            {done > 0 ? <button className="primary" onClick={finish}>Save and finish</button> : <button className="primary" onClick={() => setEnding(false)}>Keep training</button>}
          </div>
        </Sheet>
      )}
    </main>
  )
}

const EFFORTS: { value: Effort; label: string }[] = [
  { value: 'easy', label: 'Too easy' },
  { value: 'right', label: 'About right' },
  { value: 'brutal', label: 'Very hard' },
]

function EntryCard({ workout, index, entry, open, onOpen, onDone }: { workout: Workout; index: number; entry: Entry; open: boolean; onOpen: () => void; onDone: () => void }) {
  const [replacing, setReplacing] = useState(false)
  const e = exercise(entry.slot.exerciseId)
  const done = entry.sets.filter((s) => s.done).length
  const complete = entry.sets.every((s) => s.done)
  const current = entry.sets.find((s) => !s.done) ?? entry.sets.at(-1)!
  const warm = warmUp(e, entry.advice.kg)
  const mistake = MISTAKES[e.id]

  const change = (edit: (entry: Entry) => void) => editWorkout(workout.id, (w) => { edit(w.entries[index]!) })
  const editSet = (at: number, next: Partial<LoggedSet>) =>
    change((x) => {
      x.sets.forEach((s, i) => {
        // A new weight also applies to the sets still to come.
        if (i === at || (i > at && !s.done && next.kg !== undefined)) Object.assign(s, next)
      })
    })
  const toggle = async (at: number) => {
    const wasDone = entry.sets[at]!.done
    prepareSound()
    await change((x) => { x.sets[at]!.done = !wasDone })
    if (wasDone) return
    const lastOfWorkout = workout.entries.every((x, i) => (i === index ? x.sets.every((s, j) => s.done || j === at) : isDone(x)))
    if (lastOfWorkout) stopTimer()
    else startTimer('Rest', entry.slot.restSec)
  }

  // By id, because Undo can come after the workout was finished and its entries moved.
  const unskip = () => editWorkout(workout.id, (w) => { for (const x of w.entries) if (x.slot.exerciseId === e.id) delete x.skipped })
  const skip = async () => {
    await change((x) => { x.skipped = true })
    if (workout.entries.every((x, i) => i === index || isDone(x))) stopTimer()
    onDone()
    notify(`${e.name} skipped`, unskip)
  }
  const replaceButton = done === 0 && <button onClick={() => setReplacing(true)} aria-label={`Replace ${e.name}`}><Repeat size={18} aria-hidden="true" /> Replace</button>
  const sheet = replacing && <ReplaceSheet workout={workout} index={index} onClose={() => setReplacing(false)} />

  if (!open) {
    return (
      <button className={`card entry closed ${complete ? 'complete' : ''} ${entry.skipped ? 'skipped' : ''}`} onClick={onOpen} aria-expanded="false">
        <FigureThumb id={e.id} />
        <span><b>{e.name}</b><small className="tnum">{[entry.skipped ? 'Skipped today' : slotText(entry.slot), !entry.skipped && weightText(entry.slot, entry.advice.kg), done > 0 && `${done} done`].filter(Boolean).join(', ')}</small></span>
        {complete && <Check aria-label="Complete" />}
      </button>
    )
  }

  if (entry.skipped) {
    return (
      <section className="card entry" aria-label={e.name}>
        <h2>{e.name}</h2>
        <p>{done > 0 ? `You skipped the rest. The ${plural(done, 'set')} you did still count.` : 'Skipped for this workout only.'}</p>
        <div className="actions">
          {replaceButton}
          <button onClick={unskip}>Do it after all</button>
        </div>
        {sheet}
      </section>
    )
  }

  return (
    <section className="card entry" aria-label={e.name}>
      <h2>{e.name}</h2>
      {!complete && (
        <div className="actions">
          {replaceButton}
          <button onClick={skip} aria-label={`Skip ${done > 0 ? 'the rest of ' : ''}${e.name}`}><SkipForward size={18} aria-hidden="true" /> {done > 0 ? 'Skip the rest' : 'Skip'}</button>
        </div>
      )}
      <p className="advice">{entry.advice.reason}</p>
      <ExerciseArt id={e.id} />
      {mistake && <p><b>Avoid:</b> {mistake.avoid[0]!.toLowerCase() + mistake.avoid.slice(1)}</p>}
      <details className="cues"><summary>How to do it and what to avoid</summary><HowTo id={e.id} /></details>
      {warm.length > 0 && done === 0 && <p className="muted">Start with lighter sets: {warm.map((w) => `${w.reps} reps at ${kg(w.kg)}`).join(', then ')}.</p>}
      {e.load === 'barbell' && <PlateGuide kg={current.kg} />}

      <p className="muted numbers-note">{slotMeaning(entry.slot)}</p>
      <div className="sets" role="group" aria-label="Sets">
        <div className="set head" aria-hidden="true"><span>Set</span><span>{loadLabel(e.load)}</span><span>{e.timed ? 'seconds' : 'reps'}</span><span>Done</span></div>
        {entry.sets.map((s, i) => (
          <div key={i} className={`set ${s.done ? 'done' : ''}`}>
            <span className="tnum">{i + 1}</span>
            <NumberField hideLabel label={`Set ${i + 1} weight in kg`} value={s.kg} max={600} onChange={(n) => n !== null && editSet(i, { kg: n })} />
            <NumberField hideLabel label={`Set ${i + 1} ${e.timed ? 'seconds' : 'reps'}`} value={s.amount} max={600} onChange={(n) => n !== null && editSet(i, { amount: Math.round(n) })} />
            <button className="tick" aria-pressed={s.done} aria-label={`Set ${i + 1} done`} onClick={() => toggle(i)}><Check /></button>
          </div>
        ))}
      </div>
      {e.timed && !complete && <button onClick={() => { prepareSound(); startTimer('Hold', current.amount) }}>Time a {current.amount} s hold</button>}

      {complete && (
        <fieldset className="choice row effort">
          <legend>How did that feel?</legend>
          <div>
            {EFFORTS.map((o) => (
              <label key={o.value}>
                <input type="radio" name={`effort-${index}`} checked={entry.effort === o.value} onChange={async () => { await change((x) => { x.effort = o.value }); onDone() }} />
                <span><b>{o.label}</b></span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {sheet}
    </section>
  )
}

const PARTS = ['Calves', 'Thighs', 'Glutes', 'Abs', 'Chest', 'Back', 'Shoulders', 'Arms']
const EQUIPMENT: Record<LoadType, string> = { machine: 'Machine', dumbbells: 'Dumbbells', barbell: 'Barbell', bodyweight: 'No weights needed' }

const muscleNames = (muscles: Muscle[]) => muscles.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')

function ReplaceSheet({ workout, index, onClose }: { workout: Workout; index: number; onClose: () => void }) {
  const { profile, program } = useApp()
  const [query, setQuery] = useState('')
  const [keep, setKeep] = useState<'today' | 'always'>('today')
  const entry = workout.entries[index]!
  const current = exercise(entry.slot.exerciseId)
  const planned = entry.plannedId ?? current.id
  const planDay = program.days.find((d) => d.id === workout.programDayId)?.slots.map((s) => s.exerciseId) ?? []
  const taken = [...workout.entries.map((e) => e.slot.exerciseId), ...planDay.filter((id) => id !== planned)]

  const typed = query.trim() !== ''
  const { muscles, found } = typed ? searchExercises(query, options(profile, taken)) : { muscles: [current.muscles[0]!], found: alternatives(current.id, profile, taken) }
  const heading = !found.length ? null : muscles.length ? `Exercises for ${muscleNames(muscles)}` : 'Exercises with that name'

  const replace = async (id: string) => {
    await replaceExercise(workout.id, index, id, keep === 'always')
    onClose()
    notify(keep === 'always' ? 'Replaced, also in your plan' : 'Replaced for today')
  }

  return (
    <Sheet title={`Replace ${current.name}`} onClose={onClose}>
      <div className="search">
        <div className="field">
          <label htmlFor="replace-search">Which part of your body?</label>
          <input id="replace-search" type="search" autoComplete="off" enterKeyHint="search" placeholder="For example: calves" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </div>
        <div className="chips">{PARTS.map((p) => <button key={p} aria-pressed={query === p} onClick={() => setQuery(query === p ? '' : p)}>{p}</button>)}</div>
      </div>
      {planDay.includes(planned) && (
        <Choice label="For how long?" options={[{ value: 'today', label: 'Just today' }, { value: 'always', label: 'From now on' }]} value={keep} onChange={setKeep} />
      )}
      <section className="chosen" aria-label="Replacements">
        {heading ? <h3>{heading}</h3> : <p role="status">{typed ? `Nothing found for "${query.trim()}". Try a part of your body, such as calves, back or arms.` : 'No other exercise trains the same muscle with your equipment. Try another part of your body.'}</p>}
        <ul className="list">
          {found.map((c) => (
            <li key={c.id}><button onClick={() => replace(c.id)}><FigureThumb id={c.id} /><span><b>{c.name}</b><small>{EQUIPMENT[c.load]}{!c.beginnerFriendly && ', needs good technique'}</small></span></button></li>
          ))}
        </ul>
      </section>
    </Sheet>
  )
}

function Summary({ workout }: { workout: Workout }) {
  const { finished } = useApp()
  const [deleting, setDeleting] = useState(false)
  const minutes = Math.max(1, Math.round((workout.finishedAt! - workout.startedAt) / 60_000))
  const records = recordsIn(workout, finished.filter((w) => w.startedAt < workout.startedAt))
  const sets = workout.entries.reduce((n, e) => n + e.sets.length, 0)

  return (
    <main className="workout">
      <header className="bar-top">
        <a className="icon-button" href="#/" aria-label="Back to Today"><ArrowLeft /></a>
        <div><h1>{workout.name}</h1><p>{longDate(toDay(workout.startedAt))}</p></div>
      </header>
      <section className="passed"><Scene name="today" /><h2>Mission passed</h2></section>
      <dl className="stats">
        <div><dt>Time</dt><dd>{minutes} min</dd></div>
        <div><dt>Sets</dt><dd>{sets}</dd></div>
        <div><dt>Lifted</dt><dd>{num(Math.round(volume(workout)))} kg</dd></div>
      </dl>
      {records.length > 0 && (
        <section className="card note">
          <h2><Trophy size={20} aria-hidden="true" /> {plural(records.length, 'new record')}</h2>
          <ul className="slots">{records.map((r) => <li key={r.exerciseId}><span>{exercise(r.exerciseId).name}</span><span className="tnum">{setText(r.exerciseId, r.now)}</span></li>)}</ul>
        </section>
      )}
      {workout.warmUp?.done && <section className="card"><h2>Warm-up</h2><p>{warmUpText(workout.warmUp)}</p></section>}
      {workout.entries.map((e, i) => (
        <section className="card" key={i}>
          <h2>{exercise(e.slot.exerciseId).name}</h2>
          <p className="tnum">{e.sets.map((s) => setText(e.slot.exerciseId, s)).join(', ')}</p>
        </section>
      ))}
      <div className="actions">
        <button className="danger" onClick={() => setDeleting(true)}>Delete workout</button>
        <a className="button primary" href="#/">Done</a>
      </div>
      {deleting && (
        <Sheet title="Delete this workout?" onClose={() => setDeleting(false)}>
          <p>Its sets will no longer count in your progress. This cannot be undone.</p>
          <div className="actions">
            <button onClick={() => setDeleting(false)}>Cancel</button>
            <button className="danger" onClick={async () => { await deleteWorkout(workout.id); go('train', { replace: true }); notify('Workout deleted') }}>Delete workout</button>
          </div>
        </Sheet>
      )}
    </main>
  )
}

export function setText(exerciseId: string, s: { kg: number; amount: number }): string {
  const e = exercise(exerciseId)
  const amount = e.timed ? `${s.amount} s` : `${s.amount}`
  if (e.load !== 'bodyweight') return `${num(s.kg)} kg × ${amount}`
  return s.kg > 0 ? `+${num(s.kg)} kg × ${amount}` : e.timed ? amount : `${amount} reps`
}
