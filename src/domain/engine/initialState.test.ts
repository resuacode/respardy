import { describe, expect, it } from 'vitest'
import { buildGame, buildTeam } from '../__fixtures__/builders'
import { createInitialState } from './initialState'

describe('createInitialState', () => {
  it('US1-1: puntuaciones a 0, sin casillas usadas ni activa, turno del primer equipo', () => {
    const game = buildGame({ teams: [buildTeam('a'), buildTeam('b'), buildTeam('c')] })
    expect(createInitialState(game)).toStrictEqual({
      scores: { a: 0, b: 0, c: 0 },
      usedCells: [],
      turnTeamId: 'a',
      memberCursor: { a: 0, b: 0, c: 0 },
      active: null,
      finished: false,
      history: [],
    })
  })
})
