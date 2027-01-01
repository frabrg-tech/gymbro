import { AREAS } from '../domain/program'
import type { Area, Muscle } from '../domain/types'
import { BodyMap } from '../figures/BodyMap'
import { MultiChoice } from '../ui/kit'

const ALL: Area[] = ['full', 'chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'core']

/** Full body already includes the rest, so it is chosen alone. It is also what remains when nothing is chosen. */
function tidy(before: Area[], after: Area[]): Area[] {
  const added = after.find((a) => !before.includes(a))
  const parts = after.filter((a) => a !== 'full')
  return added === 'full' || parts.length === 0 ? ['full'] : parts
}

/** The single part a tap on the body map means. Glutes also belong to legs, but have their own choice. */
const partFor = (m: Muscle) => (m === 'glutes' ? 'glutes' : ALL.find((a) => a !== 'full' && AREAS[a].muscles.includes(m))!)

export function AreaPicker({ label, hint, value, onChange }: { label: string; hint: string; value: Area[]; onChange: (areas: Area[]) => void }) {
  const change = (next: Area[]) => onChange(tidy(value, next))
  const toggle = (a: Area) => change(value.includes(a) ? value.filter((v) => v !== a) : [...value, a])
  return (
    <div className="area-picker">
      <MultiChoice<Area> label={label} hint={hint} options={ALL.map((a) => ({ value: a, label: AREAS[a].label }))} value={value} onChange={change} />
      <BodyMap main={value.flatMap((a) => AREAS[a].muscles)} onPick={(m) => toggle(partFor(m))} />
    </div>
  )
}
