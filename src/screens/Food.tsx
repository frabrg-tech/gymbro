import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Minus, Plus, ScanBarcode, Search, X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { copyMeal, logCalories, logFood, removeFood, restoreFood } from '../data/actions'
import { db } from '../data/db'
import { isBarcode, productId, searchOnline } from '../data/openFoodFacts'
import { useApp } from '../data/useAppData'
import { shiftDay } from '../domain/dates'
import { FOODS, searchFoods } from '../domain/foods'
import { scale, targets, total } from '../domain/nutrition'
import type { Day, Food as FoodItem, FoodEntry, MealSlot } from '../domain/types'
import { amountText, canCountPack, GRAMS, many, startAmount, stepOf, unitsFor } from '../domain/units'
import { MEAL_LABEL, MEALS, num, relativeDay } from '../ui/format'
import { useToday } from '../ui/hooks'
import { Choice, Meter, NumberField, notify, Sheet } from '../ui/kit'
import { Scanner } from './Scanner'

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
                    <span>{f.name}<small className="tnum">{f.grams !== null && (f.amount ? `${f.amount} (${num(f.grams)} g), ` : `${num(f.grams)} g, `)}{num(f.kcal)} kcal, {num(f.protein)} g protein</small></span>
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
type View = { kind: 'search' } | { kind: 'scan' } | { kind: 'portion'; food: FoodItem } | { kind: 'manual' }

const RECENT = 12
const BUILT_IN = new Map(FOODS.map((f) => [f.id, f]))

function AddFood({ meal, day, onClose }: { meal: MealSlot; day: Day; onClose: () => void }) {
  const [view, setView] = useState<View>({ kind: 'search' })
  const [query, setQuery] = useState('')
  const [online, setOnline] = useState<Online>({ state: 'idle' })
  /** Counts lookups, so a slow answer cannot replace what was asked for later. */
  const lookups = useRef(0)
  const saves = useLiveQuery(() => db.foods.orderBy('usedAt').reverse().toArray()) ?? []
  // Foods saved by an older version have no units yet.
  const used = saves.map((f) => ({ ...f, ...(BUILT_IN.get(f.id) ?? { units: f.units ?? unitsFor({ name: f.name }) }) }))
  const byId = new Map(used.map((f) => [f.id, f]))

  const known = [...used, ...FOODS.filter((f) => !byId.has(f.id))]
  const local = query.trim() ? searchFoods(known, query) : used.slice(0, RECENT)
  const found = online.state === 'ready' && online.query === query.trim() ? online.foods.filter((f) => !local.some((l) => l.id === f.id)).map((f) => byId.get(f.id) ?? f) : []

  /** Returns `null` when it failed or something else was asked for in the meantime. */
  const ask = async (q: string): Promise<FoodItem[] | null> => {
    const mine = ++lookups.current
    setOnline({ state: 'loading' })
    try {
      const foods = await searchOnline(q)
      if (mine !== lookups.current) return null
      setOnline({ state: 'ready', query: q, foods })
      return foods
    } catch {
      if (mine === lookups.current) setOnline({ state: 'failed' })
      return null
    }
  }
  const lookUp = (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q.length >= 2) void ask(q)
  }
  const open = (food: FoodItem) => setView({ kind: 'portion', food })
  const scanned = async (code: string) => {
    const before = saves.find((f) => f.id === productId(code))
    // A product scanned before opens without a connection.
    if (before?.units) return open(before)
    setView({ kind: 'search' })
    setQuery(code)
    const product = (await ask(code))?.[0]
    if (product) setView((v) => (v.kind === 'search' ? { kind: 'portion', food: product } : v))
  }
  const back = () => {
    if (isBarcode(query.trim())) setQuery('')
    setView({ kind: 'search' })
  }
  const saved = () => {
    notify(`Added to ${MEAL_LABEL[meal].toLowerCase()}`)
    onClose()
  }
  const row = (f: FoodItem) => (
    <li key={f.id}><button onClick={() => open(f)}><span><b>{f.name}</b><small className="tnum">{num(f.per100.kcal)} kcal, {num(f.per100.protein)} g protein per 100 g</small></span></button></li>
  )

  if (view.kind === 'scan') return <Sheet title="Scan a barcode" onClose={onClose}><Scanner onCode={scanned} onBack={back} /></Sheet>
  if (view.kind === 'portion') return <Sheet title={view.food.name} onClose={onClose}><Portion food={view.food} start={startAmount(view.food, byId.get(view.food.id))} onBack={back} onSave={async (food, count, unit) => { await logFood(food, count, unit, day, meal); saved() }} /></Sheet>
  if (view.kind === 'manual') return <Sheet title="Enter calories" onClose={onClose}><Manual name={isBarcode(query.trim()) ? '' : query} onBack={() => setView({ kind: 'search' })} onSave={async (name, n) => { await logCalories(name, n, day, meal); saved() }} /></Sheet>

  return (
    <Sheet title={`Add to ${MEAL_LABEL[meal].toLowerCase()}`} onClose={onClose}>
      <button onClick={() => setView({ kind: 'scan' })}><ScanBarcode size={20} aria-hidden="true" /> Scan a barcode</button>
      <form onSubmit={lookUp} className="search" role="search">
        <label htmlFor="food-search" className="sr-only">Food name or barcode number</label>
        <input id="food-search" type="search" autoFocus autoComplete="off" placeholder="Food name or barcode number" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button disabled={query.trim().length < 2 || online.state === 'loading'}><Search size={18} aria-hidden="true" /> {online.state === 'loading' ? 'Searching…' : 'Search brands'}</button>
      </form>
      {!query.trim() && <p className="muted">{used.length ? 'Recently used' : 'Type to find common foods. Search brands looks in Open Food Facts, a free product database.'}</p>}
      <ul className="list">{local.map(row)}{found.map(row)}</ul>
      <div role="status">
        {online.state === 'failed' && <p className="error">The product search did not answer. Check your connection and try again, or enter the calories yourself.</p>}
        {online.state === 'ready' && online.query === query.trim() && found.length === 0 && (
          <p className="muted">{isBarcode(online.query) ? 'This product is not in the database, or its calories are missing. Search for it by name, or enter the calories from the label.' : 'No branded products found.'}</p>
        )}
      </div>
      <button onClick={() => setView({ kind: 'manual' })}>Enter calories yourself</button>
    </Sheet>
  )
}

const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1)
/** A tap on a button does not always leave the text field, which would then keep showing the old number. */
const leaveField = () => document.activeElement instanceof HTMLInputElement && document.activeElement.blur()

function Portion({ food, start, onBack, onSave }: { food: FoodItem; start: { unit: string; count: number }; onBack: () => void; onSave: (food: FoodItem, count: number, unit: string) => void }) {
  const [unitId, setUnitId] = useState(start.unit)
  const [count, setCount] = useState<number | null>(start.count)
  /** Weights worked out by counting the pack, by unit. */
  const [counted, setCounted] = useState<Record<string, number>>({})
  const units = (food.units ?? []).map((u) => (counted[u.one] ? { ...u, grams: counted[u.one]!, from: 'pack' as const } : u))
  const unit = units.find((u) => u.one === unitId)
  const grams = (count ?? 0) * (unit ? unit.grams : 1)
  const valid = grams > 0 && grams <= 5000
  const n = scale(food.per100, grams)
  const name = unit ? many(unit.one) : 'grams'

  const pick = (next: string) => {
    setCount(next === GRAMS ? Math.round(grams) || food.portion.grams : next === start.unit ? start.count : 1)
    setUnitId(next)
  }
  const set = (to: number) => {
    leaveField()
    setCount(to)
  }
  const step = unit ? stepOf(unit) : 0

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ ...food, units }, count!, unitId) }}>
      {units.length > 0 && <Choice label="Count it in" value={unitId} onChange={pick} options={[...units.map((u) => ({ value: u.one, label: capital(many(u.one)) })), { value: GRAMS, label: 'Grams' }]} />}
      <div className={unit && 'stepper'}>
        {unit && <button type="button" aria-label="Less" disabled={!count || count <= step} onClick={() => set((count ?? 0) - step)}><Minus /></button>}
        <NumberField key={unitId} label={`How many ${name}?`} value={count} max={5000} onChange={setCount} />
        {unit && <button type="button" aria-label="More" onClick={() => set((count ?? 0) + step)}><Plus /></button>}
      </div>
      {!unit && <div className="chips">{[0.5, 1, 2].map((m) => <button type="button" key={m} onClick={() => set(food.portion.grams * m)}>{num(food.portion.grams * m)} g</button>)}</div>}
      {unit && canCountPack(food, unit) && (
        <div className="pack">
          <NumberField
            label={`How many ${name} are in a full pack?${unit.grams ? ' (optional)' : ''}`}
            value={unit.from === 'pack' ? Math.round(food.pack! / unit.grams) : null}
            max={500}
            onChange={(pieces) => setCounted((c) => ({ ...c, [unit.one]: pieces ? food.pack! / pieces : 0 }))}
          />
          <p className="hint">{unit.from === 'pack' ? `The pack is ${num(food.pack!)} g, so one is ${num(unit.grams)} g. This is saved for next time.` : `The pack is ${num(food.pack!)} g. ${unit.grams ? `One usually weighs about ${num(unit.grams)} g, but` : 'With'} the number in the pack ${unit.grams ? 'makes it exact' : 'we can work out the weight of one'}.`}</p>
        </div>
      )}
      {unit && valid && <p className="muted" role="status">{capital(amountText(count!, unit.one))} {unit.from === 'typical' ? 'is about' : 'is'} {num(grams)} g{unit.one.endsWith('spoon') && ', for a level spoon'}.</p>}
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
