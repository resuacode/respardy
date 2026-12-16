import { describe, expect, it } from 'vitest'
import { buildGame } from '../__fixtures__/builders'
import { deepFreeze } from '../__fixtures__/deepFreeze'
import { applyAction } from './applyAction'
import { createInitialState } from './initialState'
import type { Action, GameState } from './types'

const actions: Action[] = [
  { type: 'selectCell', categoryId: 'c1', value: 100 },
  { type: 'markCorrect' },
  { type: 'selectCell', categoryId: 'c2', value: 200 },
  { type: 'markWrong' },
]

function run(): GameState {
  const game = deepFreeze(
    buildGame({ settings: { penalizeWrong: true, allowSteal: false, timerDefault: 30 } }),
  )
  let state = deepFreeze(createInitialState(game))
  for (const a of actions) {
    const r = applyAction(game, state, a)
    if (!r.ok) throw new Error(r.error.code)
    state = deepFreeze(r.value)
  }
  return state
}

describe('pureza (FR-025)', () => {
  it('no muta entradas congeladas y es determinista', () => {
    expect(() => run()).not.toThrow()
    expect(run()).toStrictEqual(run())
  })

  it('devuelve un estado nuevo y deja el original intacto', () => {
    const game = deepFreeze(buildGame())
    const s0 = deepFreeze(createInitialState(game))
    const r = applyAction(game, s0, actions[0])
    expect(r.ok && r.value).not.toBe(s0)
    expect(s0.active).toBeNull()
  })
})
