import { ChevronRight } from 'lucide-react'
import { useApp } from '../data/useAppData'
import { toDay } from '../domain/dates'
import { nextDay } from '../domain/program'
import { volume } from '../domain/stats'
import { num, plural, relativeDay } from '../ui/format'
import { go, useToday } from '../ui/hooks'
import { DayPlan } from './DayPlan'
import { begin } from './Today'

export function Train() {
  const { program, finished, inProgress } = useApp()
  const today = useToday()
  const up = nextDay(program, finished.at(-1)?.programDayId ?? null)
  return (
    <>
      <header className="page">
        <p>Your program</p>
        <h1>{program.name}</h1>
      </header>
      <ul className="why">{program.why.map((w) => <li key={w}>{w}</li>)}</ul>
      {inProgress && <button className="primary" onClick={() => go(`workout/${inProgress.id}`)}>Continue {inProgress.name}</button>}
      {program.days.map((d) => (
        <DayPlan key={d.id} day={d} open={d.id === up.id}>
          {!inProgress && <button className={d.id === up.id ? 'primary' : ''} onClick={() => begin(d)}>Start {d.name}</button>}
        </DayPlan>
      ))}
      <p className="muted">Different days, time or equipment? Change them in <a href="#/you">You</a> and the plan is rebuilt.</p>

      <h2>History</h2>
      {finished.length === 0 && <p className="muted">Finished workouts show up here with every set you did.</p>}
      <ul className="list">
        {finished.toReversed().map((w) => (
          <li key={w.id}>
            <a href={`#/workout/${w.id}`}>
              <span><b>{w.name}</b><small>{relativeDay(toDay(w.startedAt), today)}, {plural(w.entries.reduce((n, e) => n + e.sets.length, 0), 'set')}, {num(Math.round(volume(w)))} kg lifted</small></span>
              <ChevronRight aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
