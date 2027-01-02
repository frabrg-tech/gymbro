import { describe, expect, it } from 'vitest'
import { FOODS } from './foods'
import type { Food } from './types'
import { amountText, canCountPack, GRAMS, startAmount, unitsFor } from './units'

const short = (info: Parameters<typeof unitsFor>[0]) => unitsFor(info).map((u) => `${u.one} ${Math.round(u.grams * 10) / 10} ${u.from}`)
const food = (id: string) => FOODS.find((f) => f.id === id)!

describe('unitsFor', () => {
  it('works out one piece from the label', () => {
    expect(short({ name: 'Digestive', categories: ['en:biscuits'], servingSize: '2 biscuits (29,6 g)', servingGrams: 29.6, packGrams: 400 })).toEqual(['biscuit 14.8 label', 'whole pack 400 label'])
    expect(short({ name: 'Pan bauletto', servingSize: '30 g (1 fetta)', packGrams: 400 })[0]).toBe('slice 30 label')
    expect(short({ name: 'Fette biscottate', servingSize: '4 fette biscottate = 36 g' })[0]).toBe('rusk 9 label')
    expect(short({ name: 'Galettes au beurre', servingSize: '6.5 g (1 galette)' })[0]).toBe('biscuit 6.5 label')
    expect(short({ name: 'Uova fresche', quantity: '6 uova', packGrams: 330 })[0]).toBe('egg 55 label')
  })

  it('takes a small portion for one piece, without changing the usual weight for others', () => {
    expect(short({ name: 'Nutella Biscuits', servingSize: '1 portion (13.8 g)', servingGrams: 13.8 })).toEqual(['biscuit 13.8 typical'])
    expect(short({ name: 'Frollini', servingSize: '30 g' })).toEqual(['biscuit 8 typical'])
  })

  it('does not take the grams for a number of pieces', () => {
    expect(short({ name: 'Frollini', servingSize: '30 g biscotti', servingGrams: 30, packGrams: 350 })[0]).toBe('biscuit 8 typical')
  })

  it('offers spoons for what you spread or pour', () => {
    expect(short({ name: 'Philadelphia Original', packGrams: 250 })).toEqual(['tablespoon 15 typical', 'teaspoon 5 typical', 'whole pack 250 label'])
    expect(short({ name: 'Crema', servingSize: '1 cucchiaio (18 g)' })).toEqual(['tablespoon 18 label', 'teaspoon 6 typical'])
    expect(short({ name: 'Olio extra vergine di oliva' })[0]).toBe('tablespoon 10 typical')
  })

  it('goes by the kind of food, not by an ingredient in its name', () => {
    expect(short({ name: 'Nutella Biscuits', categories: ['en:biscuits'] })).toEqual(['biscuit 8 typical'])
    expect(short({ name: 'Tonno all’olio di oliva', quantity: '3 x 80 g', packGrams: 240 })).toEqual(['can 80 label', 'whole pack 240 label'])
    expect(short({ name: 'Crackers with olive oil' })[0]).toBe('cracker 6 typical')
  })

  it('weighs a container by what the pack says', () => {
    expect(short({ name: 'Yogurt bianco', quantity: '2 x 125 g', packGrams: 250 })[0]).toBe('pot 125 label')
    expect(short({ name: 'Yogurt greco', packGrams: 170 })).toEqual(['pot 170 label', 'tablespoon 15 typical'])
    expect(short({ name: 'Crackers salati', quantity: '8 x 31 g', packGrams: 248 })).toEqual(['cracker 6 typical', 'packet 31 label', 'whole pack 248 label'])
  })

  it('asks for the number in the pack when it knows nothing else', () => {
    const units = unitsFor({ name: 'Something', packGrams: 200 })
    expect(units.map((u) => u.one)).toEqual(['whole pack', 'piece'])
    const something: Food = { id: 'x', name: 'Something', per100: { kcal: 1, protein: 1, carbs: 1, fat: 1 }, portion: { grams: 100 }, units, pack: 200 }
    expect(units.map((u) => canCountPack(something, u))).toEqual([false, true])
    expect(startAmount(something)).toEqual({ unit: GRAMS, count: 100 })
  })
})

describe('startAmount', () => {
  it('starts with a normal helping, or the same as last time', () => {
    expect(startAmount(food('biscuits'))).toEqual({ unit: 'biscuit', count: 4 })
    expect(startAmount(food('avocado'))).toEqual({ unit: 'avocado', count: 0.5 })
    expect(startAmount(food('olive-oil'), { lastGrams: 8, lastUnit: 'teaspoon' })).toEqual({ unit: 'teaspoon', count: 2 })
    expect(startAmount(food('egg'), { lastGrams: 110, lastUnit: GRAMS })).toEqual({ unit: GRAMS, count: 110 })
  })

  it('reads foods saved before there were units', () => {
    expect(startAmount(food('egg'), { lastGrams: 110 })).toEqual({ unit: 'egg', count: 2 })
    expect(startAmount(food('chicken-breast'), { lastGrams: 200 })).toEqual({ unit: GRAMS, count: 200 })
  })
})

it('writes amounts the way people say them', () => {
  expect([amountText(1, 'biscuit'), amountText(0.5, 'avocado'), amountText(1.5, 'glass'), amountText(3, 'slice')]).toEqual(['1 biscuit', '½ avocado', '1½ glasses', '3 slices'])
})

it('gives every built-in food units with a weight', () => {
  expect(FOODS.filter((f) => !f.units?.length || f.units.some((u) => !u.one || !(u.grams > 0)))).toEqual([])
  expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length)
})
