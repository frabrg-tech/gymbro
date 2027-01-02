import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { completeSetup } from '../data/actions'
import { toDay } from '../domain/dates'
import { targets } from '../domain/nutrition'
import { buildProgram } from '../domain/program'
import { NumberField } from '../ui/kit'
import { Scene } from '../ui/Scene'
import { num } from '../ui/format'
import { DayPlan } from './DayPlan'
import { AimFields, BodyFields, checkBody, ScheduleFields, toProfile, type Draft, type Problems } from './ProfileFields'

const EMPTY: Draft = { name: '', sex: 'male', birthDate: '', heightCm: null, level: 'beginner', focus: 'muscle', setup: 'gym', daysPerWeek: 3, sessionLength: 60, areas: ['full'], activity: 'sitting', protect: [], calorieAdjustment: 0, calorieAdjustedOn: null }

const TITLES = ['About you', 'Your training', 'Your week', 'Your plan']

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState(EMPTY)
  const [kg, setKg] = useState<number | null>(null)
  const [problems, setProblems] = useState<Problems>({})
  const today = toDay(Date.now())
  const set = (change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }))

  const next = async (e: FormEvent) => {
    e.preventDefault()
    if (step === 0) {
      const found = checkBody(draft, kg, today)
      setProblems(found)
      if (Object.keys(found).length) return
    }
    if (step === 3) return void (await completeSetup(toProfile(draft), kg!))
    setStep(step + 1)
    window.scrollTo(0, 0)
  }

  return (
    <main className="onboarding">
      {step === 0 && <div className="cover"><Scene name="today" /><p className="wordmark">Gym<br />Bro</p></div>}
      <form onSubmit={next} noValidate>
        <header>
          {step > 0 && <button type="button" className="icon-button" aria-label="Back" onClick={() => setStep(step - 1)}><ArrowLeft /></button>}
          <p>Step {step + 1} of 4</p>
          <h1>{TITLES[step]}</h1>
          {step === 0 && <p>GymBro uses this to choose your first weights and daily calories. It stays on this device.</p>}
        </header>
        {step === 0 && (
          <BodyFields draft={draft} set={set} problems={problems}>
            <NumberField label="Weight" suffix="kg" value={kg} onChange={setKg} error={problems.kg} />
          </BodyFields>
        )}
        {step === 1 && <AimFields draft={draft} set={set} />}
        {step === 2 && <ScheduleFields draft={draft} set={set} />}
        {step === 3 && <Review draft={draft} kg={kg!} />}
        <footer><button className="primary">{step === 2 ? 'See my plan' : step === 3 ? 'Start with this plan' : 'Continue'}</button></footer>
      </form>
    </main>
  )
}

function Review({ draft, kg }: { draft: Draft; kg: number }) {
  const today = toDay(Date.now())
  const profile = toProfile(draft)
  const program = buildProgram(profile, Date.now(), today)
  const food = targets(profile, kg, today)
  return (
    <>
      <section className="card">
        <h2>{program.name}</h2>
        <ul className="why">{program.why.map((w) => <li key={w}>{w}</li>)}</ul>
      </section>
      {program.days.map((d) => <DayPlan key={d.id} day={d} setup={draft.setup} />)}
      <section className="card">
        <h2>{num(food.kcal)} kcal a day</h2>
        <p>{food.protein} g protein, {food.carbs} g carbs, {food.fat} g fat.</p>
        <p className="muted">{food.why}</p>
      </section>
      <p className="muted">This is general guidance, not medical advice. If you have an injury, a health condition, or you are pregnant, ask a doctor before you start.</p>
    </>
  )
}
