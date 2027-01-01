import type { Food } from '../domain/types'

interface Product {
  code?: string
  product_name?: string
  brands?: string | string[]
  nutriments?: Record<string, unknown>
  serving_quantity?: number | string
}

const FIELDS = 'code,product_name,brands,nutriments,serving_quantity'
const TIMEOUT_MS = 12_000

const isBarcode = (q: string) => /^\d{8,14}$/.test(q)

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
  const serving = Number(p.serving_quantity)
  const hasServing = Number.isFinite(serving) && serving > 0 && serving < 1000
  return {
    id: `off-${p.code}`,
    name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name} (${brand})` : name,
    per100: { kcal, protein: n('proteins') ?? 0, carbs: n('carbohydrates') ?? 0, fat: n('fat') ?? 0 },
    portion: hasServing ? { grams: Math.round(serving), label: '1 serving' } : { grams: 100, label: '100 g' },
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
