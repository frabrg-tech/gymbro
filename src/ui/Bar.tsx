import { platesPerSide } from '../domain/progression'
import { num } from './format'

/** Competition plate colours, with height relative to a full-size plate. */
const PLATE: Record<number, { color: string; height: number }> = {
  25: { color: 'var(--plate-red)', height: 1 },
  20: { color: 'var(--plate-blue)', height: 1 },
  15: { color: 'var(--plate-yellow)', height: 0.88 },
  10: { color: 'var(--plate-green)', height: 0.74 },
  5: { color: 'var(--plate-white)', height: 0.54 },
  2.5: { color: 'var(--plate-red)', height: 0.42 },
  1.25: { color: 'var(--plate-steel)', height: 0.34 },
}

export function PlateGuide({ kg }: { kg: number }) {
  const plates = platesPerSide(kg)
  const text = plates.length ? `${plates.map(num).join(' + ')} kg on each side` : 'Empty bar'
  return (
    <figure className="bar guide">
      <div className="sleeve" aria-hidden="true">
        {plates.map((p, i) => <i key={i} style={{ background: PLATE[p]!.color, height: `${PLATE[p]!.height * 100}%` }} />)}
      </div>
      <figcaption>{text}</figcaption>
    </figure>
  )
}

const WEEK = ['var(--plate-red)', 'var(--plate-blue)', 'var(--plate-yellow)', 'var(--plate-green)', 'var(--plate-white)', 'var(--plate-steel)']

/** One plate per finished workout this week. */
export function WeekBar({ done, target }: { done: number; target: number }) {
  const count = Math.max(done, target)
  return (
    <div className="bar week" role="img" aria-label={`${done} of ${target} workouts done this week`}>
      <div className="sleeve">
        {Array.from({ length: count }, (_, i) => (
          <i key={i} className={i < done ? 'on' : undefined} style={{ height: `${100 - Math.min(i, 5) * 9}%`, ...(i < done && { background: WEEK[i % WEEK.length] }) }} />
        ))}
      </div>
    </div>
  )
}
