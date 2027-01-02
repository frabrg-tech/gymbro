import type { Food } from '../domain/types'
import { unitsFor } from '../domain/units'

interface Product {
  code?: string
  product_name?: string
  brands?: string | string[]
  nutriments?: Record<string, unknown>
  serving_size?: string
  serving_quantity?: number | string
  quantity?: string
  product_quantity?: number | string
  categories_tags?: string[]
  /** What the name search calls `categories_tags`. */
  categories?: string[] | string
}

const FIELDS = 'code,product_name,brands,nutriments,serving_size,serving_quantity,quantity,product_quantity,categories_tags'
const TIMEOUT_MS = 12_000

export const isBarcode = (q: string) => /^\d{8,14}$/.test(q)

/** The database writes 12-digit American codes with a zero in front. */
export const productId = (barcode: string) => `off-${barcode.length === 12 ? `0${barcode}` : barcode}`

function amount(value: unknown, max: number): number | undefined {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 && n < max ? n : undefined
}

/** Skips products without calories, because they cannot be logged. */
function toFood(p: Product): Food | null {
  const n = (key: string) => {
    const v = Number(p.nutriments?.[`${key}_100g`])
    return Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null
  }
  const kcal = n('energy-kcal')
  if (!p.code || !p.product_name?.trim() || kcal === null || kcal > 900) return null
  const brand = [p.brands ?? []].flat().join(',').split(',')[0]?.replace(/^\w\w:/, '').trim()
  const name = p.product_name.trim()
  const pack = amount(p.product_quantity, 5000)
  const units = unitsFor({
    name,
    categories: p.categories_tags ?? [p.categories ?? []].flat(),
    servingSize: p.serving_size,
    servingGrams: amount(p.serving_quantity, 1000),
    quantity: p.quantity,
    packGrams: pack,
  })
  const usual = units.find((u) => u.grams > 0 && u.one !== 'whole pack')
  return {
    id: `off-${p.code}`,
    name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name} (${brand})` : name,
    per100: { kcal, protein: n('proteins') ?? 0, carbs: n('carbohydrates') ?? 0, fat: n('fat') ?? 0 },
    portion: { grams: usual?.grams ?? 100 },
    units,
    pack,
  }
}

/** Searches by name, or by barcode when the query is one. */
export async function searchOnline(query: string): Promise<Food[]> {
  const q = query.trim()
  const url = isBarcode(q)
    ? `https://world.openfoodfacts.org/api/v2/product/${q}.json?fields=${FIELDS}`
    : `https://search.openfoodfacts.org/search?${new URLSearchParams({ q, page_size: '20', fields: FIELDS })}`
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (res.status === 404) return []
  if (!res.ok) throw new Error(`Open Food Facts answered ${res.status}`)
  const body = (await res.json()) as { hits?: Product[]; product?: Product }
  const foods = (body.hits ?? (body.product ? [body.product] : [])).map(toFood).filter((f): f is Food => f !== null)
  return [...new Map(foods.map((f) => [f.id, f])).values()]
}
