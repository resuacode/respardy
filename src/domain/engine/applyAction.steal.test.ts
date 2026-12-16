import { describe, expect, it } from 'vitest'
import { buildGame, buildTeam, play } from '../__fixtures__/builders'
import { deepFreeze } from '../__fixtures__/deepFreeze'
import type { Game } from '../schema/game'
import { applyAction } from './applyAction'
import { getStealCandidates } from './selectors'
import type { Action, GameState, RejectionCode } from './types'

const select: Action = { type: 'selectCell', categoryId: 'c1', value: 200 }
const correct: Action = { type: 'markCorrect' }
const wrong: Action = { type: 'markWrong' }
const skip: Action = { type: 'skip' }
const steal = (teamId: string): Action => ({ type: 'steal', teamId })

const settings = (over: Partial<Game['settings']> = {}) => ({
  penalizeWrong: false,
  allowSteal: true,
  timerDefault: 30,
  ...over,
})
const threeTeams = (over: Partial<Game['settings']> = {}) =>
  buildGame({ teams: [buildTeam('a'), buildTeam('b'), buildTeam('c')], settings: settings(over) })

function expectRejected(game: Game, state: GameState, action: Action, code: RejectionCode) {
  const r = applyAction(game, deepFreeze(state), action)
  expect(!r.ok && r.error.code).toBe(code)
}

describe('robo tras un fallo (US3)', () => {
  it('US3-1: tras el fallo la casilla sigue activa a la espera de robo', () => {
    const game = threeTeams()
    const s = play(game, [select, wrong])
    expect(s.active).toMatchObject({ attempted: ['a'], awaitingSteal: true })
    expect(s.usedCells).toStrictEqual([])
    expect(getStealCandidates(game, s)).toStrictEqual(['b', 'c'])
  })

  it('US3-2: el equipo que roba pasa a responder', () => {
    const s = play(threeTeams(), [select, wrong, steal('c')])
    expect(s.active).toMatchObject({ responderId: 'c', awaitingSteal: false, turnTeamId: 'a' })
  })

  it('US3-3: acierto en robo suma al que roba y el turno avanza desde el que tenía el turno', () => {
    const s = play(threeTeams(), [select, wrong, steal('c'), correct])
    expect(s.scores).toStrictEqual({ a: 0, b: 0, c: 200 })
    expect(s.usedCells).toStrictEqual(['c1:200'])
    expect(s.turnTeamId).toBe('b')
  })

  it('US3-4: fallo en robo con penalización resta y la casilla sigue abierta a los demás', () => {
    const game = threeTeams({ penalizeWrong: true })
    const s = play(game, [select, wrong, steal('b'), wrong])
    expect(s.scores).toStrictEqual({ a: -200, b: -200, c: 0 })
    expect(s.active).toMatchObject({ attempted: ['a', 'b'], awaitingSteal: true })
    expect(getStealCandidates(game, s)).toStrictEqual(['c'])
  })

  it('US3-5: si todos fallan la casilla se cierra sola y el turno avanza', () => {
    const s = play(threeTeams(), [select, wrong, steal('b'), wrong, steal('c'), wrong])
    expect(s.active).toBeNull()
    expect(s.usedCells).toStrictEqual(['c1:200'])
    expect(s.turnTeamId).toBe('b')
  })

  it('US3-6: un equipo que ya lo intentó no puede robar', () => {
    const game = threeTeams()
    expectRejected(game, play(game, [select, wrong]), steal('a'), 'TEAM_ALREADY_TRIED')
  })

  it('US3-7: con el robo desactivado se rechaza', () => {
    const game = buildGame()
    expectRejected(game, play(game, [select]), steal('b'), 'STEAL_DISABLED')
  })

  it('US3-8: saltar con un robo pendiente cierra la casilla sin puntos', () => {
    const s = play(threeTeams(), [select, wrong, skip])
    expect(s.active).toBeNull()
    expect(s.scores).toStrictEqual({ a: 0, b: 0, c: 0 })
    expect(s.turnTeamId).toBe('b')
  })

  it('no se puede robar sin fallo previo ni sin casilla activa', () => {
    const game = threeTeams()
    expectRejected(game, play(game, [select]), steal('b'), 'STEAL_NOT_AVAILABLE')
    expectRejected(game, play(game, []), steal('b'), 'NO_ACTIVE_CELL')
  })

  it('robar con un equipo inexistente se rechaza', () => {
    const game = threeTeams()
    expectRejected(game, play(game, [select, wrong]), steal('zz'), 'UNKNOWN_TEAM')
  })

  it('con un robo pendiente no se puede marcar acierto ni fallo', () => {
    const game = threeTeams()
    const s = play(game, [select, wrong])
    expectRejected(game, s, correct, 'AWAITING_STEAL')
    expectRejected(game, s, wrong, 'AWAITING_STEAL')
  })

  it('caso límite: con un solo equipo nunca hay robo', () => {
    const game = buildGame({ teams: [buildTeam('a')], settings: settings() })
    const s = play(game, [select, wrong])
    expect(s.active).toBeNull()
    expect(s.turnTeamId).toBe('a')
    expect(getStealCandidates(game, s)).toStrictEqual([])
  })

  it('getStealCandidates está vacío si no hay casilla activa o no se espera robo', () => {
    const game = threeTeams()
    expect(getStealCandidates(game, play(game, []))).toStrictEqual([])
    expect(getStealCandidates(game, play(game, [select]))).toStrictEqual([])
  })

  it('saltar sin casilla activa se rechaza', () => {
    const game = threeTeams()
    expectRejected(game, play(game, []), skip, 'NO_ACTIVE_CELL')
  })
})
