import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Scale } from 'lucide-react'
import { useState } from 'react'
import { adjustCalories, startWorkout } from '../data/actions'
import { db } from '../data/db'
import { useApp } from '../data/useAppData'
import { daysBetween, shiftDay, toDay, weekStart } from '../domain/dates'
import { exercise } from '../domain/exercises'
import { calorieCheck, targets, total } from '../domain/nutrition'
import { estimateMinutes, nextDay } from '../domain/program'
import { musclesTrained, trainedDays, weekStreak } from '../domain/stats'
import type { ProgramDay } from '../domain/types'
import { kg, longDate, num, plural, relativeDay } from '../ui/format'
import { go, useToday } from '../ui/hooks'
import { Meter, notify } from '../ui/kit'
import { WeekStars } from '../ui/WeekStars'
import { ChooseSheet } from './ChooseSheet'
import { SlotList } from './DayPlan'
import { WeighInSheet } from './WeighInSheet'

export async function begin(day: ProgramDay): Promise<void> {
  const workout = await startWorkout(day)
  go(`workout/${workout.id}`)
}

const WEIGH_IN_EVERY_DAYS = 7

export function Today() {
  const { profile, program, finished, inProgress, weighIns, bodyKg } = useApp()
  const today = useToday()
  const [weighing, setWeighing] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const foods = useLiveQuery(() => db.foodLog.where('day').equals(today).toArray(), [today])

  const perWeek = program.days.length
  const thisWeek = finished.filter((w) => toDay(w.startedAt) >= weekStart(today)).length
  const streak = weekStreak(finished, perWeek, today)
  const trained = trainedDays(finished)
  const doneToday = trained.has(today)
  const up = nextDay(program, finished)
  const plan = targets(profile, bodyKg, today)
  const eaten = total(foods ?? [])
  const left = plan.kcal - eaten.kcal
  const lastWeighIn = weighIns.at(-1)!
  const change = calorieCheck(profile, weighIns, bodyKg, today)
  const weighInDue = daysBetween(lastWeighIn.day, today) >= WEIGH_IN_EVERY_DAYS
  const yesterday = musclesTrained(finished, shiftDay(today, -1))
  const stillTired = up.slots.filter((s) => yesterday.has(exercise(s.exerciseId).muscles[0]!)).length >= up.slots.length / 2

  return (
    <>
      <header className="page">
        <p>{longDate(today)}</p>
        <h1>{profile.name ? `Hi, ${profile.name}` : 'Today'}</h1>
      </header>

      {inProgress ? (
        <section className="card hero">
          <p>Mission in progress</p>
          <h2>{inProgress.name}</h2>
          <button className="primary" onClick={() => go(`workout/${inProgress.id}`)}>Continue workout</button>
        </section>
      ) : doneToday ? (
        <section className="card hero">
          <p>Done for today</p>
          <h2>Rest and eat well</h2>
          <p className="muted">Next up is {up.name}. {program.days.length <= 3 ? 'Leave at least one day before it.' : 'Muscles grow while you recover.'}</p>
          <button onClick={() => setChoosing(true)}>Train something else</button>
        </section>
      ) : (
        <section className="card hero">
          <p>Next mission, about {estimateMinutes(up.slots)} min</p>
          <h2>{up.name}</h2>
          <SlotList slots={up.slots} setup={profile.setup} />
          {stillTired && <p className="muted">You trained these muscles yesterday. Tomorrow is a better day for this one.</p>}
          <button className="primary" onClick={() => begin(up)}>Start workout</button>
          <button onClick={() => setChoosing(true)}>Choose what to train</button>
        </section>
      )}

      <section className="card">
        <div className="split">
          <h2>This week</h2>
          <span className="tnum"><b>{thisWeek}</b> of {perWeek}</span>
        </div>
        <WeekStars done={thisWeek} target={perWeek} />
        <p className="muted">{streak > 0 ? `${plural(streak, 'full week')} in a row.` : 'Every workout earns a star. Get them all by Sunday.'}</p>
      </section>

      {change && (
        <section className="card note">
          <h2>Time to change your calories</h2>
          <p>{change.reason} Eat {Math.abs(change.delta)} kcal {change.delta > 0 ? 'more' : 'less'} each day for two weeks, then check again.</p>
          <button onClick={async () => { await adjustCalories(change.delta); notify('Daily calories updated') }}>
            {change.delta > 0 ? 'Add' : 'Remove'} {Math.abs(change.delta)} kcal
          </button>
        </section>
      )}

      <a className="card link" href="#/food">
        <div className="split">
          <h2>{left >= 0 ? `${num(left)} kcal left` : `${num(-left)} kcal over`}</h2>
          <ChevronRight aria-hidden="true" />
        </div>
        <Meter label="Calories" value={eaten.kcal} target={plan.kcal} unit="kcal" />
        <Meter label="Protein" value={eaten.protein} target={plan.protein} unit="g" />
      </a>

      <section className={`card ${weighInDue ? 'note' : ''}`}>
        <div className="split">
          <div>
            <h2>{kg(lastWeighIn.kg)}</h2>
            <p className="muted">{weighInDue ? `Last weighed ${relativeDay(lastWeighIn.day, today).toLowerCase()}. Time for a new one.` : `Weighed ${relativeDay(lastWeighIn.day, today).toLowerCase()}`}</p>
          </div>
          <button onClick={() => setWeighing(true)}><Scale size={18} aria-hidden="true" /> Log weight</button>
        </div>
      </section>
      {choosing && <ChooseSheet onClose={() => setChoosing(false)} onStart={begin} />}
      {weighing && <WeighInSheet onClose={() => setWeighing(false)} />}
    </>
  )
}
