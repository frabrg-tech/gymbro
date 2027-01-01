import { Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { addGoal, removeGoal, type NewGoal } from '../data/actions'
import { useApp } from '../data/useAppData'
import { daysBetween, fromDay } from '../domain/dates'
import { exercise } from '../domain/exercises'
import { weeklyRate } from '../domain/nutrition'
import { bestSet, goalProgress, liftHistory, weeklySets } from '../domain/stats'
import type { Day, Goal } from '../domain/types'
import { kg, muscleLabel, num, plural, shortDate } from '../ui/format'
import { useToday } from '../ui/hooks'
import { Choice, NumberField, Sheet } from '../ui/kit'
import { LineChart } from '../ui/LineChart'
import { WeighInSheet } from './WeighInSheet'

export function Progress() {
  const { weighIns, goals } = useApp()
  const today = useToday()
  const [sheet, setSheet] = useState<'goal' | 'weight' | null>(null)
  const rate = weeklyRate(weighIns, today)
  const weightGoal = goals.find((g) => g.kind === 'body_weight')

  return (
    <>
      <header className="page"><h1>Progress</h1></header>

      <div className="split"><h2>Goals</h2><button onClick={() => setSheet('goal')}><Plus size={18} aria-hidden="true" /> Add goal</button></div>
      {goals.length === 0 && <p className="muted">Pick one thing to aim for, like a body weight, a lift, or your first 12 workouts.</p>}
      {goals.map((g) => <GoalCard key={g.id} goal={g} today={today} />)}

      <section className="card">
        <div className="split"><h2>Body weight</h2><button onClick={() => setSheet('weight')}>Log weight</button></div>
        <LineChart title="Body weight" unit="kg" points={weighIns.map((w) => ({ at: fromDay(w.day).getTime(), value: w.kg }))} target={weightGoal?.kind === 'body_weight' ? weightGoal.targetKg : undefined} />
        <p className="muted">{rate === null ? 'Weigh in at least four times over two weeks to see your trend.' : `Trend: ${rate >= 0 ? '+' : '−'}${Math.abs(rate).toFixed(1)} kg a week.`}</p>
      </section>

      <Lifts />
      <Volume today={today} />
      {sheet === 'goal' && <GoalSheet onClose={() => setSheet(null)} />}
      {sheet === 'weight' && <WeighInSheet onClose={() => setSheet(null)} />}
    </>
  )
}

function goalTitle(g: Goal): string {
  if (g.kind === 'body_weight') return `Reach ${kg(g.targetKg)}`
  if (g.kind === 'lift') return `${exercise(g.exerciseId).name}: ${kg(g.targetKg)}`
  return `Finish ${plural(g.target, 'workout')}`
}

function GoalCard({ goal, today }: { goal: Goal; today: Day }) {
  const { finished, weighIns } = useApp()
  const [removing, setRemoving] = useState(false)
  const p = goalProgress(goal, finished, weighIns, today)
  const now = goal.kind === 'sessions' ? `${p.current} of ${goal.target}` : `Now ${kg(p.current)}, started at ${kg(goal.startKg)}`
  const left = goal.by ? daysBetween(today, goal.by) : null
  return (
    <section className={`card ${p.reached ? 'note' : ''}`}>
      <div className="split"><h3>{goalTitle(goal)}</h3><button className="icon-button" aria-label={`Remove goal: ${goalTitle(goal)}`} onClick={() => setRemoving(true)}><Trash2 size={18} /></button></div>
      <div className="track" role="meter" aria-label={goalTitle(goal)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.ratio * 100)}><i style={{ width: `${p.ratio * 100}%` }} /></div>
      <p className="muted tnum">{p.reached ? 'Goal reached. Well done.' : [`${now}.`, left !== null && (left >= 0 ? `${plural(left, 'day')} left.` : `Was due ${shortDate(fromDay(goal.by!))}.`), p.forecast].filter(Boolean).join(' ')}</p>
      {removing && (
        <Sheet title="Remove this goal?" onClose={() => setRemoving(false)}>
          <p>{goalTitle(goal)}. Your workouts and weigh-ins stay.</p>
          <div className="actions"><button onClick={() => setRemoving(false)}>Cancel</button><button className="danger" onClick={() => removeGoal(goal.id)}>Remove goal</button></div>
        </Sheet>
      )}
    </section>
  )
}

function useLoggedLifts(): string[] {
  const { finished } = useApp()
  return [...new Set(finished.toReversed().flatMap((w) => w.entries.map((e) => e.slot.exerciseId)))]
}

function Lifts() {
  const { finished } = useApp()
  const logged = useLoggedLifts()
  const [picked, setPicked] = useState<string | null>(null)
  const id = picked ?? logged[0]
  if (!id) return <section className="card"><h2>Lifts</h2><p className="muted">After your first workout, each exercise gets its own chart here.</p></section>
  const { unit, points } = liftHistory(finished, id)
  const best = bestSet(finished, id)
  return (
    <section className="card">
      <h2>Lifts</h2>
      <div className="field">
        <label htmlFor="lift">Exercise</label>
        <select id="lift" value={id} onChange={(e) => setPicked(e.target.value)}>{logged.map((l) => <option key={l} value={l}>{exercise(l).name}</option>)}</select>
      </div>
      {points.length > 0 && <LineChart title={unit === 'kg' ? 'Estimated one-rep max' : 'Best set'} unit={unit} points={points} />}
      <p className="muted">{unit === 'kg' ? `Estimated one-rep max: the most you could lift once.${best ? ` Your heaviest set is ${kg(best.kg)} × ${best.amount}.` : ''}` : 'Your best set in each workout.'}</p>
    </section>
  )
}

const WEEKLY_SETS_GOAL = 10

function Volume({ today }: { today: Day }) {
  const { finished } = useApp()
  const rows = weeklySets(finished, today)
  const max = Math.max(WEEKLY_SETS_GOAL, ...rows.map((r) => r.sets))
  return (
    <section className="card">
      <h2>Sets per muscle, last 7 days</h2>
      <ul className="bars">
        {rows.map((r) => <li key={r.muscle}><span>{muscleLabel(r.muscle)}</span><div aria-hidden="true"><i style={{ width: `${(r.sets / max) * 100}%` }} /></div><b className="tnum">{num(r.sets)}</b></li>)}
      </ul>
      <p className="muted">Helper muscles count as half a set. Around 10 a week is a good level to grow. Beginners do well with 5 or 6.</p>
    </section>
  )
}

type Kind = Goal['kind']

function GoalSheet({ onClose }: { onClose: () => void }) {
  const { bodyKg, finished, program } = useApp()
  const logged = useLoggedLifts()
  const lifts = [...new Set([...logged, ...program.days.flatMap((d) => d.slots.map((s) => s.exerciseId))])].filter((id) => exercise(id).load !== 'bodyweight')
  const [kind, setKind] = useState<Kind>('sessions')
  const [exerciseId, setExerciseId] = useState(lifts[0] ?? '')
  const [target, setTarget] = useState<number | null>(12)
  const [by, setBy] = useState('')
  const [error, setError] = useState<string>()

  const pick = (next: Kind) => {
    setKind(next)
    setTarget(next === 'sessions' ? 12 : next === 'body_weight' ? Math.round(bodyKg) : null)
    setError(undefined)
  }
  const build = (): NewGoal | string => {
    const due = by || null
    if (kind === 'sessions') return target && target >= 1 ? { kind, target: Math.round(target), by: due } : 'Enter how many workouts.'
    if (kind === 'body_weight') {
      if (!target || target < 30 || target > 300) return 'Enter a weight from 30 to 300 kg.'
      return target === bodyKg ? 'That is your weight now. Choose a different one.' : { kind, startKg: bodyKg, targetKg: target, by: due }
    }
    const startKg = bestSet(finished, exerciseId)?.kg ?? 0
    return target && target > startKg ? { kind, exerciseId, startKg, targetKg: target, by: due } : `Enter a weight above your best, ${kg(startKg)}.`
  }
  const save = async (e: FormEvent) => {
    e.preventDefault()
    const goal = build()
    if (typeof goal === 'string') return setError(goal)
    await addGoal(goal)
    onClose()
  }

  return (
    <Sheet title="Add goal" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Choice<Kind> label="What do you want to reach?" options={[{ value: 'sessions', label: 'Workouts' }, { value: 'body_weight', label: 'Body weight' }, ...(lifts.length ? [{ value: 'lift' as const, label: 'A lift' }] : [])]} value={kind} onChange={pick} />
        {kind === 'lift' && (
          <div className="field"><label htmlFor="goal-lift">Exercise</label><select id="goal-lift" value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>{lifts.map((l) => <option key={l} value={l}>{exercise(l).name}</option>)}</select></div>
        )}
        <NumberField label="Target" suffix={kind === 'sessions' ? 'workouts' : 'kg'} value={target} onChange={setTarget} error={error} />
        <div className="field"><label htmlFor="goal-by">By when (optional)</label><input id="goal-by" type="date" value={by} onChange={(e) => setBy(e.target.value)} /></div>
        <button className="primary">Add goal</button>
      </form>
    </Sheet>
  )
}
