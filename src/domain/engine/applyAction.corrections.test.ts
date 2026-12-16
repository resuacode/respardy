import { describe, expect, it } from 'vitest'
import { buildGame, play } from '../__fixtures__/builders'
import { deepFreeze } from '../__fixtures__/deepFreeze'
import type { Game } from '../schema/game'
import { applyAction } from './applyAction'
import { createInitialState } from './initialState'
import { canUndo } from './selectors'
import type { Action, GameState, RejectionCode } from './types'

const select = (categoryId: string, value: number): Action => ({
  type: 'selectCell',
  categoryId,
  value,
})
const correct: Action = { type: 'markCorrect' }
const wrong: Action = { type: 'markWrong' }
const undo: Action = { type: 'undo' }
const adjust = (teamId: string, delta: number): Action => ({ type: 'adjustScore', teamId, delta })

function expectRejected(game: Game, state: GameState, action: Action, code: RejectionCode) {
  const r = applyAction(game, deepFreeze(state), action)
  expect(!r.ok && r.error.code).toBe(code)
}

describe('correcciones (US4)', () => {
  const game = buildGame({ settings: { penalizeWrong: true, allowSteal: true, timerDefault: 30 } })
  const actions: Action[] = [
    select('c1', 100),
    wrong,
    { type: 'steal', teamId: 'b' },
    correct,
    adjust('a', 50),
  ]

  it('US4-1: deshacer N veces devuelve el estado de N acciones antes', () => {
    const states: GameState[] = [createInitialState(game)]
    for (const a of actions) states.push(play(game, [a], states[states.length - 1]))
    let s = states[states.length - 1]
    for (let n = 1; n <= actions.length; n++) {
      s = play(game, [undo], s)
      expect(s).toStrictEqual(states[states.length - 1 - n])
    }
  })

  it('US4-2: deshacer al inicio se rechaza', () => {
    const s0 = createInitialState(game)
    expect(canUndo(s0)).toBe(false)
    expectRejected(game, s0, undo, 'NOTHING_TO_UNDO')
  })

  it('US4-3: ajustar la puntuación suma o resta y es deshacible', () => {
    const s = play(game, [adjust('a', 50), adjust('b', -100)])
    expect(s.scores).toStrictEqual({ a: 50, b: -100 })
    expect(s.history).toHaveLength(2)
    expect(canUndo(s)).toBe(true)
    expect(play(game, [undo], s).scores).toStrictEqual({ a: 50, b: 0 })
  })

  it('el ajuste se permite con una casilla activa', () => {
    const s = play(game, [select('c1', 100), adjust('b', 10)])
    expect(s.scores.b).toBe(10)
    expect(s.active).not.toBeNull()
  })

  it('ajustes no válidos: 0, no entero o equipo inexistente', () => {
    const s0 = createInitialState(game)
    expectRejected(game, s0, adjust('a', 0), 'ZERO_ADJUSTMENT')
    expectRejected(game, s0, adjust('a', 2.5), 'INVALID_ADJUSTMENT')
    expectRejected(game, s0, adjust('a', Number.NaN), 'INVALID_ADJUSTMENT')
    expectRejected(game, s0, adjust('zz', 10), 'UNKNOWN_TEAM')
  })

  it('US4-4: pasar turno sin casilla activa pasa al siguiente; con casilla activa se rechaza', () => {
    expect(play(game, [{ type: 'passTurn' }]).turnTeamId).toBe('b')
    expect(play(game, [{ type: 'passTurn' }, { type: 'passTurn' }]).turnTeamId).toBe('a')
    expectRejected(
      game,
      play(game, [select('c1', 100)]),
      { type: 'passTurn' },
      'ACTIVE_CELL_PRESENT',
    )
  })

  it('US4-5: saltar una casilla la cierra sin puntuar y el turno avanza', () => {
    const s = play(game, [select('c2', 200), { type: 'skip' }])
    expect(s.scores).toStrictEqual({ a: 0, b: 0 })
    expect(s.usedCells).toStrictEqual(['c2:200'])
    expect(s.turnTeamId).toBe('b')
  })

  it('US4-6: una acción rechazada no añade nada al historial', () => {
    const s = play(game, [select('c1', 100)])
    const r = applyAction(game, s, select('c1', 200))
    expect(r.ok).toBe(false)
    expect(s.history).toHaveLength(1)
  })
})
