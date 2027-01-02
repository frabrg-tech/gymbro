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
