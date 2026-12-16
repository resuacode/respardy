import { describe, expect, it } from 'vitest'
import { buildGame, buildTeam, play } from '../__fixtures__/builders'
import { deepFreeze } from '../__fixtures__/deepFreeze'
import { applyAction } from './applyAction'
import { createInitialState } from './initialState'
import type { Action, GameState, RejectionCode } from './types'

const select = (categoryId: string, value: number): Action => ({
  type: 'selectCell',
  categoryId,
  value,
})
const correct: Action = { type: 'markCorrect' }
const wrong: Action = { type: 'markWrong' }

function expectRejected(
  game: ReturnType<typeof buildGame>,
  state: GameState,
  action: Action,
  code: RejectionCode,
) {
  const result = applyAction(game, deepFreeze(state), action)
  expect(result.ok).toBe(false)
  if (!result.ok) {
    expect(result.error.code).toBe(code)
    expect(result.error.message).toMatch(/\S/)
  }
}

describe('applyAction · ronda básica (US1)', () => {
  it('US1-2: seleccionar una casilla libre la activa y responde el equipo en turno', () => {
    const game = buildGame()
    const state = play(game, [select('c1', 200)])
    expect(state.active).toStrictEqual({
      categoryId: 'c1',
      value: 200,
      turnTeamId: 'a',
      responderId: 'a',
      member: null,
      attempted: [],
      awaitingSteal: false,
    })
  })

  it('US1-3: acierto suma puntos, cierra la casilla y pasa el turno', () => {
    const game = buildGame()
    const state = play(game, [select('c1', 200), correct])
    expect(state.scores).toStrictEqual({ a: 200, b: 0 })
    expect(state.usedCells).toStrictEqual(['c1:200'])
    expect(state.active).toBeNull()
    expect(state.turnTeamId).toBe('b')
  })

  it('US1-4: fallo sin penalización ni robo no resta, cierra la casilla y pasa el turno', () => {
    const game = buildGame()
    const state = play(game, [select('c1', 200), wrong])
    expect(state.scores).toStrictEqual({ a: 0, b: 0 })
    expect(state.usedCells).toStrictEqual(['c1:200'])
    expect(state.active).toBeNull()
    expect(state.turnTeamId).toBe('b')
  })

  it('US1-5: fallo con penalización resta el valor (puede quedar negativo)', () => {
    const game = buildGame({
      settings: { penalizeWrong: true, allowSteal: false, timerDefault: 30 },
    })
    const state = play(game, [select('c1', 200), wrong])
    expect(state.scores.a).toBe(-200)
  })

  it('US1-6: seleccionar una casilla usada se rechaza sin cambiar el estado', () => {
    const game = buildGame()
    const state = play(game, [select('c1', 200), correct])
    expectRejected(game, state, select('c1', 200), 'CELL_USED')
  })

  it('US1-7: seleccionar con otra casilla activa se rechaza', () => {
    const game = buildGame()
    const state = play(game, [select('c1', 200)])
    expectRejected(game, state, select('c2', 100), 'ACTIVE_CELL_PRESENT')
  })

  it('US1-8: tras el último equipo el turno vuelve al primero', () => {
    const game = buildGame({ teams: [buildTeam('a'), buildTeam('b'), buildTeam('c')] })
    const state = play(game, [
      select('c1', 100),
      correct,
      select('c1', 200),
      wrong,
      select('c2', 100),
      correct,
    ])
    expect(state.turnTeamId).toBe('a')
    expect(state.scores).toStrictEqual({ a: 100, b: 0, c: 100 })
  })

  it('rechaza casillas inexistentes (categoría o valor)', () => {
    const game = buildGame()
    const state = createInitialState(game)
    expectRejected(game, state, select('nope', 100), 'UNKNOWN_CELL')
    expectRejected(game, state, select('c1', 300), 'UNKNOWN_CELL')
  })

  it('rechaza acierto o fallo sin casilla activa', () => {
    const game = buildGame()
    const state = createInitialState(game)
    expectRejected(game, state, correct, 'NO_ACTIVE_CELL')
    expectRejected(game, state, wrong, 'NO_ACTIVE_CELL')
  })

  it('registra en el historial solo las acciones aceptadas', () => {
    const game = buildGame()
    const state = play(game, [select('c1', 100), correct])
    expect(state.history.map((h) => h.action)).toStrictEqual([select('c1', 100), correct])
    expect(state.history[0].before).not.toHaveProperty('history')
  })
})
