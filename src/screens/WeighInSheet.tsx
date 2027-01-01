import { useState, type FormEvent } from 'react'
import { weighIn } from '../data/actions'
import { useApp } from '../data/useAppData'
import { toDay } from '../domain/dates'
import { NumberField, notify, Sheet } from '../ui/kit'

export function WeighInSheet({ onClose }: { onClose: () => void }) {
  const { bodyKg } = useApp()
  const today = toDay(Date.now())
  const [day, setDay] = useState(today)
  const [value, setValue] = useState<number | null>(bodyKg)
  const [error, setError] = useState<string>()

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (value === null || value < 30 || value > 300) return setError('Enter a weight from 30 to 300 kg.')
    if (!day || day > today) return setError('Choose today or an earlier day.')
    await weighIn(day, value)
    notify('Weight saved')
    onClose()
  }

  return (
    <Sheet title="Log weight" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <NumberField label="Weight" suffix="kg" value={value} onChange={setValue} autoFocus error={error} />
        <div className="field">
          <label htmlFor="weigh-day">Day</label>
          <input id="weigh-day" type="date" max={today} value={day} onChange={(e) => setDay(e.target.value)} />
        </div>
        <p className="muted">Weigh yourself in the morning, before breakfast. The trend matters more than one day.</p>
        <button className="primary">Save weight</button>
      </form>
    </Sheet>
  )
}
