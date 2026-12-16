import { describe, expect, it } from 'vitest'
import { buildGame, buildTeam, play } from '../__fixtures__/builders'
import { createInitialState } from './initialState'
import { getRanking } from './selectors'
import type { Action } from './types'

const teams = ['a', 'b', 'c', 'd'].map((id) => buildTeam(id))
const game = buildGame({ teams })
const adjust = (teamId: string, delta: number): Action => ({ type: 'adjustScore', teamId, delta })

describe('clasificación (US6)', () => {
  it('US6-2: los empatados comparten puesto y el siguiente salta (1, 1, 3, 4)', () => {
    const s = play(game, [adjust('a', 500), adjust('b', 300), adjust('c', 500), adjust('d', 100)])
    expect(getRanking(game, s)).toStrictEqual([
      { teamId: 'a', name: 'Equipo A', score: 500, position: 1 },
      { teamId: 'c', name: 'Equipo C', score: 500, position: 1 },
      { teamId: 'b', name: 'Equipo B', score: 300, position: 3 },
      { teamId: 'd', name: 'Equipo D', score: 100, position: 4 },
    ])
  })

  it('empate total: todos primeros en el orden original', () => {
    const r = getRanking(game, createInitialState(game))
    expect(r.map((e) => [e.teamId, e.position])).toStrictEqual([
      ['a', 1],
      ['b', 1],
      ['c', 1],
      ['d', 1],
    ])
  })

  it('US6-3: refleja las puntuaciones actuales, incluidas las negativas', () => {
    const s = play(game, [adjust('d', 200), adjust('a', -100)])
    expect(getRanking(game, s).map((e) => [e.teamId, e.score, e.position])).toStrictEqual([
      ['d', 200, 1],
      ['b', 0, 2],
      ['c', 0, 2],
      ['a', -100, 4],
    ])
  })
})
