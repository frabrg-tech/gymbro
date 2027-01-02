import type { Exercise, Pattern } from './exercises'
import type { Muscle } from './types'

interface Part {
  /** Everyday words, in English and Italian. */
  words: string[]
  muscles: Muscle[]
  /** The kind of exercise that fits these words best. */
  first?: Pattern
}

const PARTS: Part[] = [
  { words: ['calves', 'calf', 'calfs', 'lower leg', 'lower legs', 'back of the lower leg', 'polpacci', 'polpaccio'], muscles: ['calves'] },
  { words: ['hamstrings', 'hamstring', 'back of the thigh', 'back of the thighs', 'back of the leg', 'back of the legs', 'back thigh', 'back thighs', 'femorali', 'bicipiti femorali'], muscles: ['hamstrings'] },
  { words: ['quads', 'quadriceps', 'front of the thigh', 'front of the thighs', 'front of the leg', 'front of the legs', 'front thigh', 'front thighs', 'quadricipiti', 'quadricipite'], muscles: ['quads'] },
  { words: ['outer thigh', 'outer thighs', 'side of the hip', 'side of the hips', 'hip', 'hips', 'fianchi'], muscles: ['glutes'], first: 'glute_iso' },
  { words: ['glutes', 'glute', 'bum', 'butt', 'buttocks', 'booty', 'bottom', 'glutei', 'gluteo', 'sedere'], muscles: ['glutes'] },
  { words: ['thighs', 'thigh', 'cosce', 'coscia'], muscles: ['quads', 'hamstrings'] },
  { words: ['legs', 'leg', 'lower body', 'gambe', 'gamba'], muscles: ['quads', 'hamstrings', 'glutes', 'calves'] },
  { words: ['abs', 'ab', 'abdominals', 'core', 'belly', 'stomach', 'tummy', 'waist', 'addominali', 'addome', 'pancia'], muscles: ['core'] },
  { words: ['chest', 'pecs', 'pectorals', 'breast', 'petto', 'pettorali'], muscles: ['chest'] },
  { words: ['lower back', 'bassa schiena', 'lombari'], muscles: ['back'], first: 'back_ext' },
  { words: ['back of the shoulder', 'back of the shoulders', 'rear shoulder', 'rear shoulders'], muscles: ['shoulders'], first: 'rear_delt' },
  { words: ['side of the shoulder', 'side of the shoulders', 'side shoulders'], muscles: ['shoulders'], first: 'side_delt' },
  { words: ['shoulders', 'shoulder', 'delts', 'deltoids', 'spalle', 'spalla'], muscles: ['shoulders'] },
  { words: ['upper back', 'back', 'lats', 'schiena', 'dorsali', 'dorso'], muscles: ['back'] },
  { words: ['triceps', 'tricep', 'back of the arm', 'back of the arms', 'tricipiti', 'tricipite'], muscles: ['triceps'] },
  { words: ['biceps', 'bicep', 'front of the arm', 'front of the arms', 'bicipiti', 'bicipite'], muscles: ['biceps'] },
  { words: ['arms', 'arm', 'upper arm', 'upper arms', 'braccia', 'braccio'], muscles: ['biceps', 'triceps'] },
]

/** They say nothing about which exercise is meant. "Machine" is one, because the point may be to avoid it. */
const FILLER = new Set('the a an my of for to and or with without no not some any other another else i me you it in on at is exercise exercises machine machines muscle muscles part body train training workout something di del della per il lo la le gli un una e o macchina esercizio esercizi'.split(' '))

const simple = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z]+/g, ' ').trim()
const noArticles = (text: string) => text.replace(/\b(the|my) /g, '')

/** Longest first, so "lower back" wins over "back". */
const WORDS = PARTS.flatMap((part) => part.words.map((w) => ({ word: noArticles(w), part }))).sort((a, b) => b.word.length - a.word.length)

/** Whether one letter was missed, added or changed, or two were swapped. */
function nearly(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return true
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
}

const MIN_START = 3
const MIN_TYPO = 4

/** The parts of the body someone wrote about, and the words that are left. */
function read(query: string): { parts: Part[]; rest: string[] } {
  let text = ` ${noArticles(`${simple(query)} `).trim()} `
  const parts = new Set<Part>()
  for (const { word, part } of WORDS) {
    if (!text.includes(` ${word} `)) continue
    parts.add(part)
    text = text.replaceAll(` ${word} `, ' ')
  }
  return { parts: [...parts], rest: text.split(' ').filter((t) => t && !FILLER.has(t)) }
}

/** Parts that fit a word still being typed, or one with a typo. */
function guess(word: string): Part[] {
  const starts = word.length >= MIN_START ? WORDS.filter((w) => w.word.startsWith(word)) : []
  const found = starts.length ? starts : word.length >= MIN_TYPO ? WORDS.filter((w) => nearly(w.word, word)) : []
  return [...new Set(found.map((w) => w.part))]
}

/** How many of the words the name of an exercise has. */
const named = (e: Exercise, words: string[]) => words.filter((t) => simple(e.name).split(' ').some((w) => w.startsWith(t))).length

/** Finds exercises by everyday words for a part of the body, or by name. Keeps the order of `from` where nothing else decides. */
export function searchExercises(query: string, from: Exercise[]): { muscles: Muscle[]; found: Exercise[] } {
  const words = simple(query).split(' ').filter((t) => t && !FILLER.has(t))
  const full = from.filter((e) => named(e, words) === words.length)
  if (words.length > 1 && full.length) return { muscles: [], found: full }

  const { parts, rest } = read(query)
  const inName = (e: Exercise) => named(e, rest)
  if (!parts.length && !from.some(inName)) parts.push(...rest.flatMap(guess))

  const muscles = [...new Set(parts.flatMap((p) => p.muscles))]
  const main = from.filter((e) => muscles.includes(e.muscles[0]!))
  const pool = !muscles.length ? from : main.length ? main : from.filter((e) => e.muscles.some((m) => muscles.includes(m)))
  const best = Math.max(0, ...pool.map(inName))
  if (!muscles.length && best === 0) return { muscles, found: [] }
  const first = new Set(parts.map((p) => p.first))
  const found = pool.filter((e) => inName(e) === best).sort((a, b) => Number(first.has(b.pattern)) - Number(first.has(a.pattern)))
  return { muscles, found }
}
