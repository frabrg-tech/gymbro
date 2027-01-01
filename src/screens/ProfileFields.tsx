import { ageOn } from '../domain/dates'
import type { DailyActivity, Day, DaysPerWeek, Focus, Joint, Level, Profile, SessionLength, Setup, Sex } from '../domain/types'
import { FOCUS_LABEL, JOINT_LABEL, LEVEL_LABEL } from '../ui/format'
import { Choice, MultiChoice, NumberField, type Option } from '../ui/kit'
import { AreaPicker } from './AreaPicker'

export type Draft = Omit<Profile, 'heightCm'> & { heightCm: number | null }
export type Problems = Partial<Record<'birthDate' | 'heightCm' | 'kg', string>>

const MIN_AGE = 14

export function checkBody(d: Draft, kg: number | null, today: Day): Problems {
  const problems: Problems = {}
  const age = d.birthDate ? ageOn(d.birthDate, today) : null
  if (age === null || age > 100 || age < 0) problems.birthDate = 'Enter your date of birth.'
  else if (age < MIN_AGE) problems.birthDate = `GymBro is for people aged ${MIN_AGE} and over.`
  if (d.heightCm === null || d.heightCm < 120 || d.heightCm > 230) problems.heightCm = 'Enter a height from 120 to 230 cm.'
  if (kg === null || kg < 30 || kg > 300) problems.kg = 'Enter a weight from 30 to 300 kg.'
  return problems
}

export const toProfile = (d: Draft): Profile => ({ ...d, name: d.name.trim(), heightCm: d.heightCm! })

interface Props {
  draft: Draft
  set: (change: Partial<Draft>) => void
}

const options = <T extends string>(labels: Record<T, string>, hints?: Record<T, string>): Option<T>[] => (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value], ...(hints && { hint: hints[value] }) }))

const SEX: Record<Sex, string> = { male: 'Male', female: 'Female' }
const LEVEL_HINT: Record<Level, string> = { beginner: 'New, or under 6 months of steady training', intermediate: '6 months to 2 years, comfortable with barbells', advanced: 'More than 2 years of steady training' }
const FOCUS_HINT: Record<Focus, string> = { muscle: 'Medium reps and a small calorie surplus', strength: 'Heavier sets and longer rests', fat_loss: 'Keep muscle on a calorie deficit', health: 'Lighter weights and steady energy' }
const SETUP: Record<Setup, string> = { gym: 'Full gym', dumbbells: 'Dumbbells', bodyweight: 'No equipment' }
const ACTIVITY: Record<DailyActivity, string> = { sitting: 'Mostly sitting', mixed: 'Some walking', on_feet: 'On my feet', physical: 'Physical work' }

export function BodyFields({ draft, set, problems, children }: Props & { problems: Problems; children?: React.ReactNode }) {
  return (
    <>
      <div className="field">
        <label htmlFor="name">First name (optional)</label>
        <input id="name" type="text" autoComplete="given-name" maxLength={30} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
      </div>
      <Choice<Sex> label="Sex, for the calorie formula" options={options(SEX)} value={draft.sex} onChange={(sex) => set({ sex })} />
      <div className="field">
        <label htmlFor="birth">Date of birth</label>
        <input id="birth" type="date" autoComplete="bday" value={draft.birthDate} aria-invalid={!!problems.birthDate} aria-describedby={problems.birthDate ? 'birth-error' : undefined} onChange={(e) => set({ birthDate: e.target.value })} />
        {problems.birthDate && <p className="error" id="birth-error">{problems.birthDate}</p>}
      </div>
      <div className="pair">
        <NumberField label="Height" suffix="cm" value={draft.heightCm} onChange={(heightCm) => set({ heightCm })} error={problems.heightCm} />
        {children}
      </div>
    </>
  )
}

export function AimFields({ draft, set }: Props) {
  return (
    <>
      <Choice<Level> label="Training experience" layout="stack" options={options(LEVEL_LABEL, LEVEL_HINT)} value={draft.level} onChange={(level) => set({ level })} />
      <AreaPicker label="What should your plan train?" hint="Full body is the best start for most people. Choose parts to build the whole week around them." value={draft.areas} onChange={(areas) => set({ areas })} />
      <Choice<Focus> label="Main goal" layout="stack" options={options(FOCUS_LABEL, FOCUS_HINT)} value={draft.focus} onChange={(focus) => set({ focus })} />
    </>
  )
}

const DAYS: DaysPerWeek[] = [2, 3, 4, 5, 6]
const LENGTHS: SessionLength[] = [30, 45, 60]

export function ScheduleFields({ draft, set }: Props) {
  return (
    <>
      <Choice<DaysPerWeek> label="Days per week" options={DAYS.map((value) => ({ value, label: String(value) }))} value={draft.daysPerWeek} onChange={(daysPerWeek) => set({ daysPerWeek })} />
      <Choice<SessionLength> label="Time per session" options={LENGTHS.map((value) => ({ value, label: `${value} min` }))} value={draft.sessionLength} onChange={(sessionLength) => set({ sessionLength })} />
      <Choice<Setup> label="Equipment" options={options(SETUP)} value={draft.setup} onChange={(setup) => set({ setup })} />
      <Choice<DailyActivity> label="Your day outside the gym" options={options(ACTIVITY)} value={draft.activity} onChange={(activity) => set({ activity })} />
      <MultiChoice<Joint> label="Anything to protect?" hint="Exercises that load these joints are left out." options={options(JOINT_LABEL)} value={draft.protect} onChange={(protect) => set({ protect })} />
    </>
  )
}
