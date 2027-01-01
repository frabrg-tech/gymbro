import { useState } from 'react'
import { useApp } from '../data/useAppData'
import { shiftDay } from '../domain/dates'
import { AREAS, buildChosenDay, estimateMinutes, type Area } from '../domain/program'
import { musclesTrained } from '../domain/stats'
import type { Muscle, ProgramDay } from '../domain/types'
import { BodyMap } from '../figures/BodyMap'
import { useToday } from '../ui/hooks'
import { MultiChoice, Sheet } from '../ui/kit'
import { SlotList } from './DayPlan'

const ALL = Object.keys(AREAS) as Area[]
const musclesOf = (a: Area): Muscle[] => AREAS[a].muscles

/** Full body already includes the rest, so it is chosen alone. */
function tidy(before: Area[], after: Area[]): Area[] {
  const added = after.find((a) => !before.includes(a))
  if (added === 'full') return ['full']
  return after.length > 1 ? after.filter((a) => a !== 'full') : after
}

export function ChooseSheet({ onClose, onStart }: { onClose: () => void; onStart: (day: ProgramDay) => void }) {
  const { profile, finished } = useApp()
  const today = useToday()
  const [areas, setAreas] = useState<Area[]>(['full'])
  const choose = (next: Area[]) => setAreas(tidy(areas, next))

  const muscles = [...new Set(areas.flatMap(musclesOf))]
  const day = buildChosenDay(areas, profile, today)
  const yesterday = musclesTrained(finished, shiftDay(today, -1))
  const tired = areas.includes('full') ? [] : areas.filter((a) => musclesOf(a).some((m) => yesterday.has(m)))

  const tap = (m: Muscle) => {
    const area = ALL.find((a) => a !== 'full' && musclesOf(a).includes(m) && (m !== 'glutes' || a === 'glutes'))
    if (area) choose(areas.includes(area) ? areas.filter((a) => a !== area) : [...areas, area])
  }

  return (
    <Sheet title="What do you want to train?" onClose={onClose}>
      <BodyMap main={muscles} onPick={tap} />
      <MultiChoice<Area> label="Body parts" hint="Choose one or more. Your normal plan carries on next time." options={ALL.map((value) => ({ value, label: AREAS[value].label }))} value={areas} onChange={choose} />
      {areas.length > 0 && (
        <section className="chosen" aria-label="Your workout">
          <h3>{day.name}, about {estimateMinutes(day.slots)} min</h3>
          <SlotList slots={day.slots} />
        </section>
      )}
      {tired.length > 0 && <p className="muted">You trained {tired.map((a) => AREAS[a].label.toLowerCase()).join(' and ')} yesterday. Another day of rest would help, so pick something else if you can.</p>}
      <button className="primary stay" disabled={areas.length === 0} onClick={() => onStart(day)}>{areas.length ? `Start ${day.name.toLowerCase()}` : 'Choose a body part'}</button>
    </Sheet>
  )
}
