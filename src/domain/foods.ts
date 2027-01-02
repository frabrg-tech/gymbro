import type { Food } from './types'
import { plain, typical } from './units'

type Row = [id: string, name: string, kcal: number, protein: number, carbs: number, fat: number, start: number, ...units: string[]]

/**
 * Typical values per 100 g, rounded from public food composition tables.
 * Then the amount to start with, counted in the first unit, and each unit with its weight in grams.
 */
const ROWS: Row[] = [
  ['chicken-breast', 'Chicken breast, cooked', 165, 31, 0, 3.6, 1, 'breast 150'],
  ['chicken-thigh', 'Chicken thigh, cooked', 209, 26, 0, 10.9, 1, 'thigh 120'],
  ['turkey-breast', 'Turkey breast, cooked', 147, 30, 0, 2.1, 1, 'portion 150', 'slice 20'],
  ['beef-lean', 'Lean beef, cooked', 217, 26, 0, 12, 1, 'steak 150'],
  ['minced-beef', 'Minced beef 10% fat, cooked', 217, 26, 0, 12, 1, 'portion 125'],
  ['pork-loin', 'Pork loin, cooked', 196, 29, 0, 8, 1, 'chop 150'],
  ['bresaola', 'Bresaola', 151, 32, 0.4, 2, 5, 'slice 10'],
  ['ham-cooked', 'Cooked ham', 138, 20, 1, 6, 2, 'slice 25'],
  ['prosciutto', 'Prosciutto crudo', 224, 26, 0.3, 13, 3, 'slice 17'],
  ['salmon', 'Salmon, cooked', 206, 22, 0, 12, 1, 'fillet 150'],
  ['tuna-water', 'Tuna in water, drained', 116, 26, 0, 1, 1, 'can 80'],
  ['tuna-oil', 'Tuna in oil, drained', 198, 29, 0, 8, 1, 'can 80'],
  ['cod', 'Cod, cooked', 105, 23, 0, 0.9, 1, 'fillet 150'],
  ['prawns', 'Prawns, cooked', 99, 24, 0.2, 0.3, 1, 'portion 120', 'prawn 10'],
  ['egg', 'Egg, whole', 143, 12.6, 0.7, 9.5, 1, 'egg 55'],
  ['egg-white', 'Egg white', 52, 10.9, 0.7, 0.2, 3, 'egg white 33'],
  ['tofu', 'Tofu, firm', 144, 15, 3, 9, 1, 'portion 125'],
  ['greek-yogurt-0', 'Greek yogurt 0%', 59, 10, 3.6, 0.4, 1, 'pot 170', 'tablespoon 15'],
  ['yogurt-plain', 'Plain whole yogurt', 61, 3.5, 4.7, 3.3, 1, 'pot 125', 'tablespoon 15'],
  ['skyr', 'Skyr', 63, 11, 4, 0.2, 1, 'pot 150', 'tablespoon 15'],
  ['milk-semi', 'Semi-skimmed milk', 47, 3.4, 4.9, 1.6, 1, 'glass 200', 'tablespoon 15'],
  ['milk-whole', 'Whole milk', 61, 3.2, 4.8, 3.3, 1, 'glass 200', 'tablespoon 15'],
  ['mozzarella', 'Mozzarella', 280, 20, 2, 21, 1, 'ball 125', 'slice 20'],
  ['parmesan', 'Parmesan', 402, 33, 0, 30, 1, 'tablespoon 10', 'teaspoon 3'],
  ['ricotta', 'Ricotta', 158, 9, 4, 12, 1, 'portion 100', 'tablespoon 15', 'teaspoon 5'],
  ['cream-cheese', 'Cream cheese, such as Philadelphia', 230, 5.4, 4.3, 21, 1, 'tablespoon 15', 'teaspoon 5'],
  ['cottage-cheese', 'Cottage cheese', 98, 11, 3.4, 4.3, 1, 'small tub 150', 'tablespoon 15'],
  ['whey', 'Whey protein powder', 390, 78, 7, 6, 1, 'scoop 30', 'tablespoon 8'],
  ['rice-cooked', 'White rice, cooked', 130, 2.7, 28, 0.3, 1, 'plate 200', 'tablespoon 15'],
  ['rice-dry', 'White rice, uncooked', 360, 7, 79, 0.6, 1, 'portion 80', 'tablespoon 12'],
  ['pasta-dry', 'Pasta, uncooked', 357, 13, 72, 1.5, 1, 'portion 80'],
  ['pasta-cooked', 'Pasta, cooked', 158, 5.8, 31, 0.9, 1, 'plate 200'],
  ['bread-white', 'White bread', 265, 9, 49, 3.2, 1, 'thick slice 50'],
  ['bread-wholemeal', 'Wholemeal bread', 247, 13, 41, 3.4, 1, 'slice 40'],
  ['toast-bread', 'Toast bread, sliced', 270, 8.5, 49, 4, 2, 'slice 25'],
  ['rusks', 'Rusks (fette biscottate)', 408, 11, 76, 6, 3, 'rusk 9'],
  ['crackers', 'Crackers', 428, 9.4, 72, 11, 5, 'cracker 6'],
  ['oats', 'Oats', 379, 13, 67, 6.5, 1, 'bowl 50', 'tablespoon 10'],
  ['muesli', 'Muesli', 370, 10, 66, 6, 1, 'bowl 50', 'tablespoon 10'],
  ['cornflakes', 'Corn flakes', 378, 7, 84, 0.9, 1, 'bowl 30'],
  ['potato', 'Potato, boiled', 87, 1.9, 20, 0.1, 1, 'large potato 200', 'small potato 100'],
  ['sweet-potato', 'Sweet potato, baked', 90, 2, 21, 0.2, 1, 'sweet potato 200'],
  ['quinoa', 'Quinoa, cooked', 120, 4.4, 21, 1.9, 1, 'plate 180', 'tablespoon 15'],
  ['couscous', 'Couscous, cooked', 112, 3.8, 23, 0.2, 1, 'plate 180', 'tablespoon 15'],
  ['lentils', 'Lentils, cooked', 116, 9, 20, 0.4, 1, 'bowl 200', 'tablespoon 15'],
  ['chickpeas', 'Chickpeas, cooked', 164, 8.9, 27, 2.6, 1, 'bowl 150', 'tablespoon 15'],
  ['beans', 'Borlotti beans, cooked', 136, 9.3, 24, 0.5, 1, 'bowl 150', 'tablespoon 15'],
  ['pizza-margherita', 'Pizza margherita', 240, 10, 31, 8.5, 1, 'pizza 350', 'slice 45'],
  ['lasagne', 'Lasagne with meat', 150, 8, 13, 7.5, 1, 'portion 300'],
  ['tomato-sauce', 'Tomato sauce', 45, 1.4, 6, 1.6, 1, 'ladle 80', 'tablespoon 15'],
  ['pesto', 'Basil pesto', 450, 5, 6, 45, 2, 'tablespoon 15', 'teaspoon 5'],
  ['banana', 'Banana', 89, 1.1, 23, 0.3, 1, 'banana 120'],
  ['apple', 'Apple', 52, 0.3, 14, 0.2, 1, 'apple 180'],
  ['orange', 'Orange', 47, 0.9, 12, 0.1, 1, 'orange 150'],
  ['berries', 'Mixed berries', 50, 1, 11, 0.4, 1, 'handful 100'],
  ['grapes', 'Grapes', 69, 0.7, 18, 0.2, 1, 'small bunch 120'],
  ['avocado', 'Avocado', 160, 2, 8.5, 14.7, 0.5, 'avocado 200'],
  ['tomato', 'Tomatoes', 18, 0.9, 3.9, 0.2, 1, 'large tomato 150', 'cherry tomato 15'],
  ['salad', 'Green salad', 17, 1.3, 3, 0.2, 1, 'bowl 80'],
  ['broccoli', 'Broccoli, cooked', 35, 2.4, 7, 0.4, 1, 'portion 150'],
  ['courgette', 'Courgette, cooked', 20, 1.3, 3.5, 0.3, 1, 'courgette 200'],
  ['spinach', 'Spinach, cooked', 23, 3, 3.8, 0.3, 1, 'portion 150'],
  ['carrots', 'Carrots', 41, 0.9, 10, 0.2, 1, 'carrot 80'],
  ['olive-oil', 'Olive oil', 884, 0, 0, 100, 1, 'tablespoon 10', 'teaspoon 4'],
  ['butter', 'Butter', 717, 0.9, 0.1, 81, 1, 'knob 10', 'teaspoon 5', 'tablespoon 14'],
  ['peanut-butter', 'Peanut butter', 598, 24, 20, 50, 1, 'tablespoon 20', 'teaspoon 7'],
  ['almonds', 'Almonds', 579, 21, 22, 50, 1, 'handful 30', 'almond 1.2'],
  ['walnuts', 'Walnuts', 654, 15, 14, 65, 1, 'handful 30', 'walnut 5'],
  ['mayonnaise', 'Mayonnaise', 680, 1, 2, 75, 1, 'tablespoon 15', 'teaspoon 5'],
  ['hummus', 'Hummus', 237, 8, 15, 17, 3, 'tablespoon 17', 'teaspoon 6'],
  ['honey', 'Honey', 304, 0.3, 82, 0, 1, 'tablespoon 15', 'teaspoon 5'],
  ['jam', 'Jam', 250, 0.4, 62, 0.1, 1, 'tablespoon 20', 'teaspoon 7'],
  ['hazelnut-spread', 'Chocolate hazelnut spread, such as Nutella', 539, 6.3, 57.5, 30.9, 1, 'tablespoon 15', 'teaspoon 5'],
  ['sugar', 'Sugar', 400, 0, 100, 0, 1, 'teaspoon 5', 'tablespoon 12'],
  ['chocolate-dark', 'Dark chocolate 70%', 598, 7.8, 46, 43, 2, 'square 10'],
  ['biscuits', 'Plain biscuits', 450, 7, 74, 14, 4, 'biscuit 7.5'],
  ['croissant', 'Croissant', 406, 8, 46, 21, 1, 'croissant 60'],
  ['gelato', 'Gelato', 210, 3.8, 25, 11, 2, 'scoop 60'],
  ['crisps', 'Potato crisps', 536, 7, 53, 35, 1, 'small bag 30'],
  ['rice-cakes', 'Rice cakes', 387, 8, 82, 2.8, 2, 'rice cake 9'],
  ['protein-bar', 'Protein bar', 360, 33, 35, 12, 1, 'bar 55'],
  ['orange-juice', 'Orange juice', 45, 0.7, 10, 0.2, 1, 'glass 200'],
  ['cola', 'Cola', 42, 0, 10.6, 0, 1, 'can 330', 'glass 200'],
  ['beer', 'Beer', 43, 0.5, 3.6, 0, 1, 'bottle 330', 'glass 200'],
  ['wine', 'Wine', 83, 0.1, 2.6, 0, 1, 'glass 125'],
  ['coffee-milk', 'Cappuccino', 40, 2.2, 3.4, 2, 1, 'cup 150'],
]

export const FOODS: Food[] = ROWS.map(([id, name, kcal, protein, carbs, fat, start, ...rest]) => {
  const units = rest.map(typical)
  return { id, name, per100: { kcal, protein, carbs, fat }, portion: { grams: start * units[0]!.grams }, units }
})

export function searchFoods(foods: Food[], query: string): Food[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return foods.filter((f) => words.every((w) => plain(f.name).includes(w)))
}
