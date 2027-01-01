import { useState } from 'react'
import { exercise } from '../domain/exercises'
import { estimateMinutes } from '../domain/program'
import type { ProgramDay, Slot } from '../domain/types'
import { FigureThumb } from '../figures/Figure'
import { ExerciseSheet } from './ExerciseInfo'

export const slotText = (s: Slot) => `${s.sets} × ${s.min}–${s.max}${exercise(s.exerciseId).timed ? ' s' : ''}`

export function SlotList({ slots }: { slots: Slot[] }) {
  const [shown, setShown] = useState<string | null>(null)
  return (
    <>
      <ul className="slots exercises">
        {slots.map((s) => (
          <li key={s.exerciseId}>
            <button type="button" onClick={() => setShown(s.exerciseId)}>
              <FigureThumb id={s.exerciseId} />
              <span>{exercise(s.exerciseId).name}</span>
              <span className="tnum muted">{slotText(s)}</span>
            </button>
          </li>
        ))}
      </ul>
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
