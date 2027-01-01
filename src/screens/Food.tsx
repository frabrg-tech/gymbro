import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { copyMeal, logCalories, logFood, removeFood, restoreFood } from '../data/actions'
import { db } from '../data/db'
import { searchOnline } from '../data/openFoodFacts'
import { useApp } from '../data/useAppData'
import { shiftDay } from '../domain/dates'
import { FOODS, searchFoods } from '../domain/foods'
import { scale, targets, total } from '../domain/nutrition'
import type { Day, Food as FoodItem, FoodEntry, MealSlot } from '../domain/types'
import { MEAL_LABEL, MEALS, num, relativeDay } from '../ui/format'
import { useToday } from '../ui/hooks'
import { Meter, NumberField, notify, Sheet } from '../ui/kit'

export function Food() {
  const { profile, bodyKg } = useApp()
  const today = useToday()
  /** `null` follows today, so the screen moves on at midnight. */
  const [chosen, setChosen] = useState<Day | null>(null)
  const day = chosen ?? today
  const [adding, setAdding] = useState<MealSlot | null>(null)
  const log = useLiveQuery(() => db.foodLog.where('day').anyOf(day, shiftDay(day, -1)).sortBy('addedAt'), [day]) ?? []
  const items = log.filter((f) => f.day === day)
  const before = log.filter((f) => f.day !== day)
  const plan = targets(profile, bodyKg, today)
  const eaten = total(items)
  const left = plan.kcal - eaten.kcal

  const remove = async (f: FoodEntry) => {
    await removeFood(f.id)
    notify(`${f.name} removed`, () => void restoreFood(f))
  }

  return (
    <>
      <header className="page">
        <div className="day-nav">
          <button className="icon-button" aria-label="Previous day" onClick={() => setChosen(shiftDay(day, -1))}><ChevronLeft /></button>
          <p>{relativeDay(day, today)}</p>
          <button className="icon-button" aria-label="Next day" disabled={day >= today} onClick={() => { const next = shiftDay(day, 1); setChosen(next >= today ? null : next) }}><ChevronRight /></button>
        </div>
        <h1>{left >= 0 ? `${num(left)} kcal left` : `${num(-left)} kcal over`}</h1>
      </header>
      <section className="card">
        <Meter label="Calories" value={eaten.kcal} target={plan.kcal} unit="kcal" />
        <div className="macros">
          <Meter label="Protein" value={eaten.protein} target={plan.protein} unit="g" />
          <Meter label="Carbs" value={eaten.carbs} target={plan.carbs} unit="g" />
          <Meter label="Fat" value={eaten.fat} target={plan.fat} unit="g" />
        </div>
      </section>
      {MEALS.map((meal) => {
        const list = items.filter((f) => f.meal === meal)
        const last = before.filter((f) => f.meal === meal)
        return (
          <section className="card meal" key={meal} aria-label={MEAL_LABEL[meal]}>
            <div className="split">
              <h2>{MEAL_LABEL[meal]}</h2>
              {list.length > 0 && <span className="tnum muted">{num(total(list).kcal)} kcal</span>}
            </div>
            {list.length > 0 && (
              <ul className="foods">
                {list.map((f) => (
                  <li key={f.id}>
                    <span>{f.name}<small className="tnum">{f.grams !== null && `${num(f.grams)} g, `}{num(f.kcal)} kcal, {num(f.protein)} g protein</small></span>
                    <button className="icon-button" aria-label={`Remove ${f.name}`} onClick={() => remove(f)}><X size={18} /></button>
                  </li>
                ))}
              </ul>
            )}
            <div className="actions">
              <button onClick={() => setAdding(meal)} aria-label={`Add food to ${MEAL_LABEL[meal].toLowerCase()}`}><Plus size={18} aria-hidden="true" /> Add food</button>
              {list.length === 0 && last.length > 0 && <button onClick={() => copyMeal(last, day)}>Same as the day before</button>}
            </div>
          </section>
        )
      })}
      {adding && <AddFood meal={adding} day={day} onClose={() => setAdding(null)} />}
    </>
  )
}

type Online = { state: 'idle' } | { state: 'loading' } | { state: 'failed' } | { state: 'ready'; query: string; foods: FoodItem[] }
type View = { kind: 'search' } | { kind: 'portion'; food: FoodItem; grams: number } | { kind: 'manual' }

const RECENT = 12

function AddFood({ meal, day, onClose }: { meal: MealSlot; day: Day; onClose: () => void }) {
  const [view, setView] = useState<View>({ kind: 'search' })
  const [query, setQuery] = useState('')
  const [online, setOnline] = useState<Online>({ state: 'idle' })
  const used = useLiveQuery(() => db.foods.orderBy('usedAt').reverse().toArray()) ?? []
  const lastGrams = new Map(used.map((f) => [f.id, f.lastGrams]))

  const known = [...used, ...FOODS.filter((f) => !lastGrams.has(f.id))]
  const local = query.trim() ? searchFoods(known, query) : used.slice(0, RECENT)
  const found = online.state === 'ready' && online.query === query.trim() ? online.foods.filter((f) => !local.some((l) => l.id === f.id)) : []

  const lookUp = async (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q.length < 2) return
    setOnline({ state: 'loading' })
    try {
      setOnline({ state: 'ready', query: q, foods: await searchOnline(q) })
    } catch {
      setOnline({ state: 'failed' })
    }
  }
  const saved = () => {
    notify(`Added to ${MEAL_LABEL[meal].toLowerCase()}`)
    onClose()
  }
  const open = (food: FoodItem) => setView({ kind: 'portion', food, grams: lastGrams.get(food.id) ?? food.portion.grams })
  const row = (f: FoodItem) => (
    <li key={f.id}><button onClick={() => open(f)}><span><b>{f.name}</b><small className="tnum">{num(f.per100.kcal)} kcal, {num(f.per100.protein)} g protein per 100 g</small></span></button></li>
  )

  if (view.kind === 'portion') return <Sheet title={view.food.name} onClose={onClose}><Portion food={view.food} start={view.grams} onBack={() => setView({ kind: 'search' })} onSave={async (grams) => { await logFood(view.food, grams, day, meal); saved() }} /></Sheet>
  if (view.kind === 'manual') return <Sheet title="Enter calories" onClose={onClose}><Manual name={query} onBack={() => setView({ kind: 'search' })} onSave={async (name, n) => { await logCalories(name, n, day, meal); saved() }} /></Sheet>

  return (
    <Sheet title={`Add to ${MEAL_LABEL[meal].toLowerCase()}`} onClose={onClose}>
      <form onSubmit={lookUp} className="search" role="search">
        <label htmlFor="food-search" className="sr-only">Food name or barcode number</label>
        <input id="food-search" type="search" autoFocus autoComplete="off" placeholder="Food name or barcode number" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button disabled={query.trim().length < 2 || online.state === 'loading'}><Search size={18} aria-hidden="true" /> {online.state === 'loading' ? 'Searching…' : 'Search brands'}</button>
      </form>
      {!query.trim() && <p className="muted">{used.length ? 'Recently used' : 'Type to find common foods. Search brands looks in Open Food Facts, a free product database.'}</p>}
      <ul className="list">{local.map(row)}{found.map(row)}</ul>
      <div role="status">
        {online.state === 'failed' && <p className="error">The product search did not answer. Check your connection and try again, or enter the calories yourself.</p>}
        {online.state === 'ready' && online.query === query.trim() && found.length === 0 && <p className="muted">No branded products found.</p>}
      </div>
      <button onClick={() => setView({ kind: 'manual' })}>Enter calories yourself</button>
    </Sheet>
  )
}

function Portion({ food, start, onBack, onSave }: { food: FoodItem; start: number; onBack: () => void; onSave: (grams: number) => void }) {
  const [grams, setGrams] = useState<number | null>(start)
  const valid = grams !== null && grams > 0
  const n = scale(food.per100, grams ?? 0)
  const { portion } = food
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (valid) onSave(grams) }}>
      <NumberField label="Amount" suffix="g" value={grams} max={5000} onChange={setGrams} autoFocus />
      <div className="chips">
        {[0.5, 1, 2].map((m) => <button type="button" key={m} onClick={() => setGrams(portion.grams * m)}>{num(portion.grams * m)} g{m === 1 && portion.label !== `${portion.grams} g` && ` (${portion.label})`}</button>)}
      </div>
      <dl className="stats">
        <div><dt>Calories</dt><dd>{num(n.kcal)}</dd></div>
        <div><dt>Protein</dt><dd>{num(n.protein)} g</dd></div>
        <div><dt>Carbs</dt><dd>{num(n.carbs)} g</dd></div>
        <div><dt>Fat</dt><dd>{num(n.fat)} g</dd></div>
      </dl>
      <div className="actions"><button type="button" onClick={onBack}>Back</button><button className="primary" disabled={!valid}>Add food</button></div>
    </form>
  )
}

function Manual({ name: start, onBack, onSave }: { name: string; onBack: () => void; onSave: (name: string, n: { kcal: number; protein: number; carbs: number; fat: number }) => void }) {
  const [name, setName] = useState(start)
  const [kcal, setKcal] = useState<number | null>(null)
  const [protein, setProtein] = useState<number | null>(null)
  const [carbs, setCarbs] = useState<number | null>(null)
  const [fat, setFat] = useState<number | null>(null)
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (kcal) onSave(name.trim() || 'Quick entry', { kcal, protein: protein ?? 0, carbs: carbs ?? 0, fat: fat ?? 0 }) }}>
      <div className="field"><label htmlFor="manual-name">What was it?</label><input id="manual-name" type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="pair">
        <NumberField label="Calories" suffix="kcal" value={kcal} max={10000} onChange={setKcal} autoFocus />
        <NumberField label="Protein (optional)" suffix="g" value={protein} max={1000} onChange={setProtein} />
        <NumberField label="Carbs (optional)" suffix="g" value={carbs} max={1000} onChange={setCarbs} />
        <NumberField label="Fat (optional)" suffix="g" value={fat} max={1000} onChange={setFat} />
      </div>
      <div className="actions"><button type="button" onClick={onBack}>Back</button><button className="primary" disabled={!kcal}>Add food</button></div>
    </form>
  )
}
