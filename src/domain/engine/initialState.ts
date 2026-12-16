import type { Game } from '../schema/game'
import type { GameState } from './types'

/** Estado inicial de una partida ya validada (FR-011). */
export function createInitialState(game: Game): GameState {
  const zeros = Object.fromEntries(game.teams.map((t) => [t.id, 0]))
  return {
    scores: { ...zeros },
    usedCells: [],
    turnTeamId: game.teams[0].id,
    memberCursor: { ...zeros },
    active: null,
    finished: false,
    history: [],
  }
}
