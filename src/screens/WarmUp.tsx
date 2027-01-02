import { Check } from 'lucide-react'
import { useState } from 'react'
import { editWorkout } from '../data/actions'
import { useApp } from '../data/useAppData'
import type { Setup, WarmUp, WarmUpMachine, Workout } from '../domain/types'
import { WARM_UPS, warmUpChoices, warmUpText } from '../domain/warmUp'
import { FigureThumb, MovingFigure, warmUpId } from '../figures/Figure'
import { Choice, Sheet } from '../ui/kit'
import { prepareSound, startTimer, stopTimer } from './RestTimer'

const PACE = 'The right pace: you breathe faster but can still talk.'

function WarmUpArt({ machine }: { machine: WarmUpMachine }) {
  return (
    <div className="warm-up-art">
      <MovingFigure id={warmUpId(machine)} />
      <ol className="steps">{WARM_UPS[machine].steps.map((s) => <li key={s}>{s}</li>)}</ol>
    </div>
  )
}

/** The first line of every exercise list. */
export function WarmUpRow({ plan: { machine, minutes }, onOpen }: { plan: WarmUp; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen}>
        <FigureThumb id={warmUpId(machine)} />
        <span>Warm-up<small>{WARM_UPS[machine].name}</small></span>
        <span className="tnum muted">{minutes} min</span>
      </button>
    </li>
  )
}

export function WarmUpSheet({ plan: { machine }, setup, onClose }: { plan: WarmUp; setup: Setup; onClose: () => void }) {
  const others = warmUpChoices(setup).filter((m) => m !== machine)
  return (
    <Sheet title={`Warm-up: ${WARM_UPS[machine].name.toLowerCase()}`} onClose={onClose}>
      <p>{WARM_UPS[machine].why}</p>
      <WarmUpArt machine={machine} />
      <p className="muted">{PACE}{others.length > 0 && ` In the workout you can also choose the ${others.map((m) => WARM_UPS[m].name.toLowerCase()).join(' or the ')}.`}</p>
    </Sheet>
  )
}

/** Opens by itself until the warm-up is done or the first set is ticked, so nobody has to do it to go on. */
export function WarmUpCard({ workout, warmUp, started }: { workout: Workout; warmUp: WarmUp; started: boolean }) {
  const { profile } = useApp()
  const [opened, setOpened] = useState<boolean | null>(null)
  const open = opened ?? (!warmUp.done && !started)
  const choices = warmUpChoices(profile.setup)
  const change = (next: Partial<WarmUp>) => editWorkout(workout.id, (w) => { if (w.warmUp) Object.assign(w.warmUp, next) })
  const finish = async () => {
    // After the first set, a running timer is for the rest between sets.
    if (!started) stopTimer()
    await change({ done: true })
    setOpened(null)
  }

  if (!open) {
    return (
      <button className={`card entry closed ${warmUp.done ? 'complete' : ''}`} onClick={() => setOpened(true)} aria-expanded="false">
        <FigureThumb id={warmUpId(warmUp.machine)} />
        <span><b>Warm-up</b><small>{warmUpText(warmUp)}</small></span>
        {warmUp.done && <Check aria-label="Complete" />}
      </button>
    )
  }

  return (
    <section className="card entry" aria-label="Warm-up">
      <h2>Warm-up, {warmUp.minutes} min</h2>
      <p className="advice">{WARM_UPS[warmUp.machine].why}</p>
      {choices.length > 1 && <Choice<WarmUpMachine> label="Which machine?" options={choices.map((value) => ({ value, label: WARM_UPS[value].name }))} value={warmUp.machine} onChange={(machine) => change({ machine })} />}
      <WarmUpArt machine={warmUp.machine} />
      <p className="muted">{PACE}</p>
      <div className="actions">
        <button onClick={() => { prepareSound(); startTimer('Warm-up', warmUp.minutes * 60) }}>Start {warmUp.minutes} min timer</button>
        <button className="primary" onClick={finish}>Warm-up done</button>
      </div>
    </section>
  )
}
