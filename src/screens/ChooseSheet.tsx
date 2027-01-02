import { useState } from 'react'
import { useApp } from '../data/useAppData'
import { shiftDay } from '../domain/dates'
import { AREAS, buildChosenDay, estimateMinutes } from '../domain/program'
import { musclesTrained } from '../domain/stats'
import type { Area, ProgramDay } from '../domain/types'
import { useToday } from '../ui/hooks'
import { Sheet } from '../ui/kit'
import { AreaPicker } from './AreaPicker'
import { SlotList } from './DayPlan'

export function ChooseSheet({ onClose, onStart }: { onClose: () => void; onStart: (day: ProgramDay) => void }) {
  const { profile, finished } = useApp()
  const today = useToday()
  const [areas, setAreas] = useState<Area[]>(['full'])
  const day = buildChosenDay(areas, profile, today)
  const yesterday = musclesTrained(finished, shiftDay(today, -1))
  const tired = areas.includes('full') ? [] : areas.filter((a) => AREAS[a].muscles.some((m) => yesterday.has(m)))

  return (
    <Sheet title="What do you want to train?" onClose={onClose}>
      <AreaPicker label="Body parts" hint="Choose one or more, just for this workout. Your plan carries on next time." value={areas} onChange={setAreas} />
      <section className="chosen" aria-label="Your workout">
        <h3>{day.name}, about {estimateMinutes(day.slots)} min</h3>
        <SlotList slots={day.slots} setup={profile.setup} />
      </section>
      {tired.length > 0 && <p className="muted">You trained {tired.map((a) => AREAS[a].label.toLowerCase()).join(' and ')} yesterday. Another day of rest would help, so pick something else if you can.</p>}
      <button className="primary stay" onClick={() => onStart(day)}>Start {day.name.toLowerCase()}</button>
    </Sheet>
  )
}
