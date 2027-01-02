import type { Setup, WarmUp, WarmUpMachine, Workout } from './types'

export const WARM_UP_MIN = 5

interface WarmUpInfo {
  name: string
  /** Completes "5 min …". */
  on: string
  why: string
  steps: [string, string, string]
}

export const WARM_UPS: Record<WarmUpMachine, WarmUpInfo> = {
  elliptical: { name: 'Elliptical', on: 'on the elliptical', why: 'The best start for most days: it warms up your arms and legs together and is gentle on your joints.', steps: ['Stand tall, one hand on each moving handle.', 'Push and pull the handles while your feet stay flat on the pedals.', 'Start very easy and go a little faster every minute.'] },
  bike: { name: 'Exercise bike', on: 'on the bike', why: 'Good for leg days and the easiest on your knees. Your arms stay cold, so circle them for a moment afterwards.', steps: ['Set the seat so your knee is slightly bent at the lowest point.', 'Choose a light resistance and turn your legs smoothly.', 'Start very easy and go a little faster every minute.'] },
  treadmill: { name: 'Treadmill', on: 'on the treadmill', why: 'The simplest one: a brisk walk. You do not need to run.', steps: ['Clip on the safety key and start slowly.', 'Walk briskly and let your arms swing. Add a small slope if it feels too easy.', 'Start very easy and go a little faster every minute.'] },
  march: { name: 'March on the spot', on: 'marching on the spot', why: 'No machine needed. It warms up your whole body at home.', steps: ['March on the spot and swing your arms.', 'After two minutes, lift your knees higher.', 'Finish with ten slow arm circles in each direction.'] },
}

/** The first one is what the coach recommends. */
export const warmUpChoices = (setup: Setup): WarmUpMachine[] => (setup === 'gym' ? ['elliptical', 'bike', 'treadmill'] : ['march'])

/** Starts with what the person used last time. */
export function planWarmUp(setup: Setup, finished: Workout[]): WarmUp {
  const choices = warmUpChoices(setup)
  const last = finished.findLast((w) => w.warmUp?.done && choices.includes(w.warmUp.machine))?.warmUp?.machine
  return { machine: last ?? choices[0]!, minutes: WARM_UP_MIN, done: false }
}

export const warmUpText = (w: WarmUp) => `${w.minutes} min ${WARM_UPS[w.machine].on}`
