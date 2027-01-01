import { exercise } from '../domain/exercises'
import { estimateMinutes } from '../domain/program'
import type { ProgramDay, Slot } from '../domain/types'

export const slotText = (s: Slot) => `${s.sets} × ${s.min}–${s.max}${exercise(s.exerciseId).timed ? ' s' : ''}`

export function SlotList({ slots }: { slots: Slot[] }) {
  return (
    <ul className="slots">
      {slots.map((s) => <li key={s.exerciseId}><span>{exercise(s.exerciseId).name}</span><span className="tnum muted">{slotText(s)}</span></li>)}
    </ul>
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
