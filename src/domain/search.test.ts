import { expect, it } from 'vitest'
import { EXERCISES } from './exercises'
import { searchExercises } from './search'

const gym = EXERCISES.filter((e) => e.setups.includes('gym'))
const ids = (query: string) => searchExercises(query, gym).found.map((e) => e.id)
const muscles = (query: string) => searchExercises(query, gym).muscles

it('understands everyday words for parts of the body, also unfinished, misspelled or in Italian', () => {
  const calves = ['machine-calf-raise', 'leg-press-calf-raise', 'seated-calf-raise', 'dumbbell-calf-raise']
  for (const q of ['calves', 'Calf', 'calv', 'calfs', 'claves', 'my calves', 'I need to train the calves', 'calves without the machine', 'polpacci', ' CALVES! ']) expect(ids(q), q).toEqual(calves)
  expect(muscles('legs')).toEqual(['quads', 'hamstrings', 'glutes', 'calves'])
  expect(muscles('back of my thighs')).toEqual(['hamstrings'])
  expect(muscles('back of the arm')).toEqual(['triceps'])
  expect(muscles('back')).toEqual(['back'])
  expect(muscles('butt')).toEqual(['glutes'])
  expect(muscles('pancia')).toEqual(['core'])
  expect(muscles('chest and arms')).toEqual(expect.arrayContaining(['chest', 'biceps', 'triceps']))
  expect(ids('lower back')[0]).toBe('back-extension')
  expect(ids('outer thighs')[0]).toBe('hip-abduction')
})

it('finds exercises by name, before reading the words as a part of the body', () => {
  expect(ids('leg press')).toEqual(['leg-press', 'single-leg-press', 'leg-press-calf-raise'])
  expect(ids('one arm row')).toEqual(['dumbbell-row'])
  expect(ids('back squat')).toEqual(['back-squat'])
  expect(ids('pulldown')).toEqual(['lat-pulldown', 'close-grip-pulldown'])
})

it('finds nothing for words it does not know', () => {
  for (const q of ['xyzzy', '?', 'the', '12']) expect(ids(q), q).toEqual([])
})
