import { describe, expect, it } from 'vitest'
import { buildGame } from '../__fixtures__/builders'
import { applyAction } from './applyAction'
import { createInitialState } from './initialState'
import type { GameState } from './types'

describe('rendimiento', () => {
  it('SC-006: aplicar una acción con 200 entradas de historial tarda menos de 50 ms', () => {
    const game = buildGame()
    let s: GameState = createInitialState(game)
    for (let i = 0; i < 200; i++) {
      const r = applyAction(game, s, { type: 'adjustScore', teamId: 'a', delta: 1 })
      if (r.ok) s = r.value
    }
    expect(s.history).toHaveLength(200)
    const t0 = performance.now()
    applyAction(game, s, { type: 'selectCell', categoryId: 'c1', value: 100 })
    applyAction(game, s, { type: 'undo' })
    expect(performance.now() - t0).toBeLessThan(50)
  })
})
