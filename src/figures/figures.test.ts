import { expect, it } from 'vitest'
import { EXERCISES } from '../domain/exercises'
import { FIGURES } from './poses'
import { FLOOR_Y, overreach, solve } from './rig'

it('draws every exercise, with limbs that reach and nothing below the floor', () => {
  const problems: string[] = []
  for (const { id } of EXERCISES) {
    const figure = FIGURES[id]
    if (!figure) {
      problems.push(`${id}: no drawing`)
      continue
    }
    for (const at of ['start', 'end'] as const) {
      const view = figure.view ?? 'side'
      const gap = overreach(figure[at], view)
      if (gap > 2) problems.push(`${id} ${at}: a limb is ${gap.toFixed(1)} short`)
      const j = solve(figure[at], view)
      const lowest = Math.max(...[j.hip, j.shoulder, j.head, ...j.toes, ...[...j.arms, ...j.legs].flatMap((l) => [l.joint, l.to])].map((p) => p[1]))
      if (!figure.noFloor && lowest > FLOOR_Y + 2) problems.push(`${id} ${at}: ${(lowest - FLOOR_Y).toFixed(1)} below the floor`)
    }
  }
  const known = new Set(EXERCISES.map((e) => e.id))
  for (const id of Object.keys(FIGURES)) if (!known.has(id)) problems.push(`${id}: no such exercise`)
  expect(problems).toEqual([])
})
