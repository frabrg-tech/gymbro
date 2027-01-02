import type { Food, Unit, UsedFood } from './types'

/** The unit id for plain grams. Every food can be entered this way. */
export const GRAMS = 'g'
const WHOLE_PACK = 'whole pack'
const EATEN_WHOLE = ['biscuit', 'bar', 'croissant', 'wrap', 'roll']
const SPOONS = ['tablespoon', 'teaspoon']

export const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')

/** Reads `biscuit 7.5` as a biscuit of 7.5 g. */
export function typical(text: string): Unit {
  const at = text.lastIndexOf(' ')
  return { one: text.slice(0, at), grams: Number(text.slice(at + 1)), from: 'typical' }
}

export const many = (one: string) => (/(s|ch|sh|x|potato|tomato)$/.test(one) ? `${one}es` : `${one}s`)

const FRACTIONS: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' }

/** `1½ biscuits`, `½ whole pack`. */
export function amountText(count: number, one: string): string {
  const whole = Math.floor(count)
  const fraction = FRACTIONS[count - whole]
  const n = fraction ? `${whole || ''}${fraction}` : String(Math.round(count * 100) / 100)
  return `${n} ${count <= 1 ? one : many(one)}`
}

/** How much one tap on plus or minus changes the amount. */
export const stepOf = (u: Unit) => (u.one === WHOLE_PACK ? 0.25 : u.one === 'tablespoon' || u.grams >= 100 ? 0.5 : 1)

/** Whether counting what is in the pack gives a better weight for one. */
export const canCountPack = (food: Food, u: Unit) => food.pack !== undefined && u.from !== 'label' && !SPOONS.includes(u.one) && u.one !== 'glass' && u.one !== 'scoop'

const round = (n: number) => Math.round(n * 100) / 100

/** The amount to start from: the same as last time, or else one normal helping. */
export function startAmount(food: Food, used?: Pick<UsedFood, 'lastGrams' | 'lastUnit'>): { unit: string; count: number } {
  const units = food.units ?? []
  if (used?.lastUnit) {
    const unit = units.find((u) => u.one === used.lastUnit && u.grams > 0)
    if (unit) return { unit: unit.one, count: round(used.lastGrams / unit.grams) }
  }
  const first = units.find((u) => u.grams > 0 && u.one !== WHOLE_PACK)
  if (used) {
    // Foods logged before there were units: 110 g of egg is clearly two eggs, 200 g of chicken is not a number of breasts.
    const count = first ? round(used.lastGrams / first.grams) : 0
    return !used.lastUnit && first && count > 0 && Number.isInteger(count * 2) ? { unit: first.one, count } : { unit: GRAMS, count: used.lastGrams }
  }
  return first ? { unit: first.one, count: round(food.portion.grams / first.grams) } : { unit: GRAMS, count: food.portion.grams }
}

/** Words for one piece, in the languages labels often use. The first match wins, so the more exact words come first. */
const WORDS: [words: string, one: string][] = [
  ['tablespoons?|tbsp|cucchiai(?:o)?|cucharadas?|cuilleres? a soupe|essloffel', 'tablespoon'],
  ['teaspoons?|tsp|cucchiaini?o?|cucharaditas?|cuilleres? a cafe|teeloffel', 'teaspoon'],
  ['rusks?|fett[ae] biscottat[ae]|biscottes?|zwieback', 'rusk'],
  ['rice cakes?|corn cakes?|gallett[ae]|galettes? de (?:riz|mais)|reiswaffeln?', 'rice cake'],
  ['crackers?', 'cracker'],
  ['biscuits?|cookies?|biscott[oi]|galletas?|galettes?|kekse?', 'biscuit'],
  ['slices?|fett[ae]|fettin[ae]|tranches?|rebanadas?|lonchas?|scheiben?', 'slice'],
  ['squares?|quadratin[oi]|quadrett[oi]|carres?|stucke?', 'square'],
  ['bars?|barrett[ae]|barres?|barritas?|riegel', 'bar'],
  ['eggs?|uov[oa]|oeufs?|huevos?|eier', 'egg'],
  ['croissants?|cornett[oi]', 'croissant'],
  ['rolls?|buns?|panin[oi]|panecillos?|brotchen', 'roll'],
  ['wraps?|tortillas?|piadin[ae]', 'wrap'],
  ['wafers?', 'wafer'],
  ['pots?|vasett[oi]|yogurts?|yaourts?|becher', 'pot'],
  ['cans?|lattin[ae]|scatolett[ae]|canettes?|latas?|dosen?', 'can'],
  ['bottles?|bottigli[ae]|bottigliett[ae]|bouteilles?|botellas?|flaschen?', 'bottle'],
  ['glass(?:es)?|bicchier[ei]|verres?|vasos?', 'glass'],
  ['scoops?|misurin[oi]|dosett[ae]', 'scoop'],
  ['sachets?|bustin[ae]|packets?|pacchett[oi]', 'packet'],
  ['pieces?|pezz[oi]|piezas?|pcs|pz', 'piece'],
]
const COUNTS = WORDS.map(([words, one]) => ({ one, match: new RegExp(`(\\d+(?:[.,]\\d+)?|1/2)\\s*(?:x\\s*)?(?!(?:g|gr|ml|cl|kg|l|oz|kcal|grams?|grammi|x)\\b)(?:[a-z]+ )?(?:${words})\\b`) }))

const numberIn = (s: string) => (s === '1/2' ? 0.5 : Number(s.replace(',', '.')))

/** Finds `2 biscuits` in `30 g (2 biscuits)`. */
function countIn(text: string): { one: string; count: number } | null {
  for (const { one, match } of COUNTS) {
    const count = numberIn(text.match(match)?.[1] ?? '0')
    if (count > 0 && count <= 100) return { one, count }
  }
  return null
}

const WEIGHT = '(\\d+(?:[.,]\\d+)?)\\s*(g|gr|grams?|grammi|ml|cl)\\b'

/** Drinks count 1 ml as 1 g, which is close enough for calories. */
function weightIn(text: string, before = ''): { times: number; grams: number } | null {
  const m = text.match(new RegExp(`${before}${WEIGHT}`))
  if (!m) return null
  const [times, amount, unit] = before ? [Number(m[1]), m[2]!, m[3]] : [1, m[1]!, m[2]]
  return { times, grams: numberIn(amount) * (unit === 'cl' ? 10 : 1) }
}

interface Kind {
  /** Exact category names in Open Food Facts. */
  tags: string[]
  /** Used when the categories do not say. */
  name: RegExp
  units: Unit[]
  /** One unit is a whole container, so in a multipack it weighs what the pack says. */
  container?: boolean
}

const kind = (units: string, tags: string, name: RegExp, container = false): Kind => ({ units: units.split(', ').map(typical), tags: tags.split(' '), name, container })

/** What one piece or spoon usually weighs. Order matters: biscuits with honey are biscuits. */
const KINDS: Kind[] = [
  kind('rusk 9', 'rusks', /fett[ae] biscottat|\brusks?\b|\bbiscottes\b|zwieback/),
  kind('rice cake 9', 'puffed-rice-cakes puffed-cereal-cakes', /\b(rice|corn) cakes?\b|gallett[ae] di|galettes? de (riz|mais)/),
  kind('cracker 6', 'crackers crackers-appetizers', /\bcrackers?\b/),
  kind('wafer 8', 'wafers', /\bwafers?\b/),
  kind('bar 40', 'bars cereal-bars protein-bars energy-bars', /\bbars?\b|barrett[ae]\b|\bbarres?\b/, true),
  kind('biscuit 8', 'biscuits', /\b(biscuits?|cookies?|biscott[oi]|frollin[oi]|galletas?|kekse?)\b/),
  kind('croissant 50', 'croissants', /\b(croissants?|cornett[oi])\b/),
  kind('wrap 60', 'tortillas wheat-tortillas corn-tortillas', /\b(tortillas?|wraps?|piadin[ae])\b/),
  kind('roll 60', 'hamburger-buns burger-buns buns', /\b(buns?|bread rolls?|panin[oi])\b/),
  kind('tablespoon 8, teaspoon 3', 'bread-crumbs breadcrumbs', /bread ?crumbs|pan(e )?grattat?ug?iat?o|pangrattato|chapelure/),
  kind('slice 30', 'breads sliced-breads club-sandwich-breads white-breads wholemeal-breads crispbreads toasts', /\b(breads?|toasts?|pane|pancarre|pan bauletto|pain( de mie)?|brot)\b/),
  kind('egg 55', 'eggs chicken-eggs', /\b(eggs|uova|oeufs|huevos)\b/),
  kind('fish finger 28', 'fish-fingers breaded-fish-sticks', /\bfish fingers?\b|bastoncini/),
  kind('sausage 60', 'sausages', /\b(sausages?|salsicc[ei]a?|wurstel|frankfurters?)\b/),
  kind('slice 20', 'hams white-hams sliced-cheeses turkey-breasts chicken-breast-slices dry-cured-hams', /\bham\b|prosciutto|\bbresaola\b|\bsottilette\b|\bfesa di tacchino\b|\bjambon\b/),
  kind('slice 6', 'salami dry-sausages', /\b(salami|salame|pepperoni)\b/),
  kind('can 80', 'canned-tunas tunas canned-fishes', /\b(tuna|tonno|thon)\b/, true),
  kind('tablespoon 15, teaspoon 5', 'cream-cheeses cheese-spreads ricotta mascarpone salted-spreads', /\b(cream cheese|philadelphia|robiola|stracchino|crescenza|ricotta|mascarpone|formaggio (fresco )?spalmabile|fromage a tartiner)\b/),
  kind('pot 125, tablespoon 15', 'yogurts skyrs greek-style-yogurts dairy-desserts puddings', /\b(yogh?urts?|yaourts?|skyr|budin[oi]|puddings?)\b/, true),
  kind('tablespoon 15, teaspoon 5', 'hazelnut-spreads chocolate-spreads cocoa-and-hazelnuts-spreads', /nutella|hazelnut spread|chocolate spread|crema (spalmabile|di nocciole|alle nocciole)|pate a tartiner/),
  kind('tablespoon 20, teaspoon 7', 'peanut-butters nut-butters', /(peanut|almond|nut) butter|burro di arachidi|crema di (arachidi|mandorle)|beurre de cacahu/),
  kind('tablespoon 10, teaspoon 3', 'rolled-oats mueslis breakfast-cereals', /\b(oats?|muesli|granola|cereali|corn ?flakes|fiocchi d.?avena|porridge)\b/),
  kind('square 10', 'chocolates dark-chocolates milk-chocolates', /\b(chocolate|cioccolat[oa]|chocolat)\b/),
  kind('scoop 30, tablespoon 8', 'protein-powders', /\bwhey\b|protein powder|proteine in polvere/),
  kind('tablespoon 15, teaspoon 5', 'pestos green-pestos mayonnaises ketchup tomato-ketchup sauces hummus creams', /\b(pesto|mayonnaise|mayo|maionese|ketchup|mustard|senape|hummus|sauce|salsa|cooking cream|panna)\b/),
  kind('tablespoon 15, teaspoon 5', 'honeys', /\b(honey|miele|miel)\b/),
  kind('tablespoon 20, teaspoon 7', 'jams fruit-and-vegetable-preserves marmalades', /\b(jams?|marmalade|marmellat[ae]|confettur[ae]|confiture)\b/),
  kind('tablespoon 10, teaspoon 4', 'olive-oils vegetable-oils extra-virgin-olive-oils', /^(olive|sunflower|seed|extra virgin).* oil\b|^olio\b/),
  kind('teaspoon 5, tablespoon 14', 'butters margarines', /\b(butter|burro|margarin[ae]|beurre)\b/),
  kind('teaspoon 5, tablespoon 12', 'sugars', /\b(sugar|zucchero|sucre)\b/),
  kind('glass 200', 'milks fruit-juices sodas beverages plant-based-milk-alternatives plant-based-beverages', /\b(milk|latte|lait|juice|succo|jus)\b/),
]

export interface PackInfo {
  name: string
  /** Like `en:biscuits`. */
  categories?: string[]
  /** Like `2 biscuits (25 g)`. */
  servingSize?: string
  servingGrams?: number
  /** Like `6 x 40 g`. */
  quantity?: string
  packGrams?: number
}

/** The ways to count a branded food, from what its pack says and otherwise from what such food usually weighs. */
export function unitsFor({ name, categories = [], servingSize = '', servingGrams, quantity = '', packGrams }: PackInfo): Unit[] {
  const tags = new Set(categories.map((c) => c.replace(/^en:/, '')))
  const words = plain(name)
  const found = KINDS.find((k) => k.tags.some((t) => tags.has(t))) ?? KINDS.find((k) => k.name.test(words))
  const units: Unit[] = []
  const add = (u: Unit) => {
    if (u.grams >= 0 && u.grams <= 2000 && !units.some((x) => x.one === u.one)) units.push(u)
  }

  const size = plain(servingSize)
  const grams = servingGrams ?? weightIn(size)?.grams
  const inServing = countIn(size)
  const inPack = countIn(plain(quantity))
  const multi = weightIn(plain(quantity), '\\b(\\d{1,2})\\s*[x×*]\\s*')
  if (inServing && grams) add({ one: inServing.one, grams: grams / inServing.count, from: 'label' })
  if (inServing?.one === 'tablespoon' && grams) add({ one: 'teaspoon', grams: grams / inServing.count / 3, from: 'typical' })
  if (!units.length && inPack && packGrams) add({ one: inPack.one, grams: packGrams / inPack.count, from: 'label' })
  for (const u of found?.units ?? []) {
    const isSpoon = SPOONS.includes(u.one)
    // The label already said what one piece is, so a second kind of piece would only confuse.
    if (!isSpoon && units.length > 0) continue
    add(!isSpoon && found?.container && multi ? { ...u, grams: multi.grams, from: 'label' } : !isSpoon && found?.container && packGrams && packGrams <= u.grams * 1.7 ? { ...u, grams: packGrams, from: 'label' } : { ...u })
  }
  const counted = units.length > 0
  // "1 portion (13.8 g)" of something eaten whole is nearly always one piece.
  const first = units[0]
  if (first?.from === 'typical' && EATEN_WHOLE.includes(first.one) && grams && grams > first.grams * 0.6 && grams < first.grams * 1.8) first.grams = grams
  if (!counted && grams) add({ one: 'serving', grams, from: 'label' })
  if (multi && multi.times > 1 && !found?.container) add({ one: 'packet', grams: multi.grams, from: 'label' })
  if (packGrams && !units.some((u) => u.grams === packGrams)) add({ one: WHOLE_PACK, grams: packGrams, from: 'label' })
  // Zero until someone counts the pieces in the pack.
  if (!counted && packGrams) add({ one: 'piece', grams: 0, from: 'typical' })
  return units
}
