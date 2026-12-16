import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, play } from '../__fixtures__/builders'
import { deepFreeze } from '../__fixtures__/deepFreeze'
import { applyAction } from './applyAction'
import { createInitialState } from './initialState'
import type { Action } from './types'

const select = (categoryId: string, value: number): Action => ({
  type: 'selectCell',
  categoryId,
  value,
})
const correct: Action = { type: 'markCorrect' }

/** Tablero 1×2: dos casillas. */
const game = buildGame({ categories: [buildCategory('c1', [100, 200])] })
const all: Action[] = [select('c1', 100), correct, select('c1', 200), correct]

describe('fin de partida (US6)', () => {
  it('US6-1: la partida termina al cerrar la última casilla', () => {
    expect(play(game, all.slice(0, 2)).finished).toBe(false)
    expect(play(game, all).finished).toBe(true)
  })

  it('US6-1: una partida terminada no admite seleccionar ni pasar turno', () => {
    const s = deepFreeze(play(game, all))
    for (const action of [select('c1', 100), { type: 'passTurn' } as Action]) {
      const r = applyAction(game, s, action)
      expect(!r.ok && r.error.code).toBe('GAME_FINISHED')
    }
  })

  it('US6-1: una partida terminada sí admite ajustar puntuación y deshacer', () => {
    const s = play(game, [...all, { type: 'adjustScore', teamId: 'b', delta: 50 }])
    expect(s.scores).toStrictEqual({ a: 100, b: 250 }) // B ganó 200 con la segunda casilla
    expect(play(game, [{ type: 'undo' }], s).finished).toBe(true)
  })

  it('US6-4: deshacer la última acción reabre la partida', () => {
    const s = play(game, [...all, { type: 'undo' }])
    expect(s.finished).toBe(false)
    expect(s.active).not.toBeNull()
  })

  it('caso límite: deshacer una partida terminada hasta el inicio recupera el estado inicial exacto', () => {
    const s = play(game, [...all, ...all.map((): Action => ({ type: 'undo' }))])
    expect(s).toStrictEqual(createInitialState(game))
  })
})
