import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildTeam, play } from '../__fixtures__/builders'
import { createInitialState } from './initialState'
import { getRanking } from './selectors'
import type { Action, GameState } from './types'

const rows = [100, 200, 300, 400, 500]
const teamIds = ['a', 'b', 'c', 'd']
const game = buildGame({
  rows,
  categories: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((id) => buildCategory(id, rows)),
  teams: teamIds.map((id) => buildTeam(id)),
  settings: { penalizeWrong: true, allowSteal: true, timerDefault: 30 },
})

describe('partida completa', () => {
  it('SC-003: 6×5 con 4 equipos, robos, penalización y deshacer coincide con el cálculo a mano', () => {
    let s: GameState = createInitialState(game)
    for (let i = 0; i < 30; i++) {
      const categoryId = `c${Math.floor(i / 5) + 1}`
      const value = rows[i % 5]
      expect(s.turnTeamId).toBe(teamIds[i % 4])
      // Patrón: 0 → acierto · 1 → fallo + robo del siguiente equipo con acierto · 2 → fallo y salto
      const pattern: Action[][] = [
        [{ type: 'markCorrect' }],
        [
          { type: 'markWrong' },
          { type: 'steal', teamId: teamIds[(i + 1) % 4] },
          { type: 'markCorrect' },
        ],
        [{ type: 'markWrong' }, { type: 'skip' }],
      ]
      s = play(game, [{ type: 'selectCell', categoryId, value }, ...pattern[i % 3]], s)
      if (i === 10) {
        // Error del presentador corregido al momento
        s = play(game, [{ type: 'adjustScore', teamId: 'a', delta: 1000 }, { type: 'undo' }], s)
      }
    }
    // Calculado a mano (patrón sobre los 30 valores): a=100, b=200, c=−100, d=−200
    expect(s.finished).toBe(true)
    expect(s.scores).toStrictEqual({ a: 100, b: 200, c: -100, d: -200 })
    expect(getRanking(game, s).map((e) => [e.teamId, e.position])).toStrictEqual([
      ['b', 1],
      ['a', 2],
      ['c', 3],
      ['d', 4],
    ])
  })
})
