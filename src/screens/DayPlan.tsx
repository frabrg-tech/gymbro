import { useState } from 'react'
import { useAppIfReady } from '../data/useAppData'
import { exercise } from '../domain/exercises'
import { estimateMinutes } from '../domain/program'
import { advise } from '../domain/progression'
import type { ProgramDay, Slot } from '../domain/types'
import { FigureThumb } from '../figures/Figure'
import { kg } from '../ui/format'
import { useNow } from '../ui/hooks'
import { ExerciseSheet } from './ExerciseInfo'

export const slotText = (s: Slot) => `${s.sets} × ${s.min}–${s.max}${exercise(s.exerciseId).timed ? ' s' : ''}`

/** What to load or pick up, or null when your own body weight is enough. */
export function weightText(s: Slot, amount: number): string | null {
  if (amount === 0) return null
  return { barbell: `${kg(amount)} with the bar`, dumbbells: `${kg(amount)} dumbbell`, machine: kg(amount), bodyweight: `${kg(amount)} added` }[exercise(s.exerciseId).load]
}

/** Says what the short form means, for people new to the gym. */
export const slotMeaning = (s: Slot) =>
  `${slotText(s)} means ${s.sets} ${exercise(s.exerciseId).timed ? 'holds' : 'sets'} of ${s.min} to ${s.max} ${exercise(s.exerciseId).timed ? 'seconds' : 'reps'}.`

function NumbersNote({ slots, weights }: { slots: Slot[]; weights: boolean }) {
  const counted = slots.find((s) => !exercise(s.exerciseId).timed)
  const held = slots.find((s) => exercise(s.exerciseId).timed)
  return (
    <p className="muted numbers-note">
      {counted ? `${slotMeaning(counted)} ` : held && `${slotMeaning(held)} `}
      {counted && held && 'With an "s" it is seconds. '}
      {weights && 'The kilos are a suggestion, so change them if they feel wrong.'}
    </p>
  )
}

export function SlotList({ slots }: { slots: Slot[] }) {
  const [shown, setShown] = useState<string | null>(null)
  const app = useAppIfReady()
  const now = useNow(60_000)
  const weightFor = (s: Slot) => app && weightText(s, advise(s, app.finished, app.profile, app.bodyKg, now).kg)
  return (
    <>
      <ul className="slots exercises">
        {slots.map((s) => (
          <li key={s.exerciseId}>
            <button type="button" onClick={() => setShown(s.exerciseId)}>
              <FigureThumb id={s.exerciseId} />
              <span>{exercise(s.exerciseId).name}{weightFor(s) && <small className="tnum">{weightFor(s)}</small>}</span>
              <span className="tnum muted">{slotText(s)}</span>
            </button>
          </li>
        ))}
      </ul>
      <NumbersNote slots={slots} weights={slots.some(weightFor)} />
      {shown && <ExerciseSheet id={shown} onClose={() => setShown(null)} />}
    </>
  )
}

export function DayPlan({ day, children, open = false }: { day: ProgramDay; children?: React.ReactNode; open?: boolean }) {
  return (
    <details className="card day" open={open}>
      <summary>
        <h3>{day.name}</h3>
        <span className="muted">{day.slots.length} exercises, about {estimateMinutes(day.slots)} min</span>
      </summary>
      <SlotList slots={day.slots} />
      {children}
    </details>
  )
}
