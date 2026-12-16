import { ok, type Result } from '../result'
import type { Game } from '../schema/game'
import { adjustScore } from './handlers/adjustScore'
import { markCorrect } from './handlers/markCorrect'
import { markWrong } from './handlers/markWrong'
import { passTurn } from './handlers/passTurn'
import { selectCell } from './handlers/selectCell'
import { skip } from './handlers/skip'
import { steal } from './handlers/steal'
import { undo } from './handlers/undo'
import { reject } from './rejections'
import type { Action, GameState, Rejection, Snapshot } from './types'

type ReducibleAction = Exclude<Action, { type: 'undo' }>

function dispatch(game: Game, s: Snapshot, action: ReducibleAction): Result<Snapshot, Rejection> {
  switch (action.type) {
    case 'selectCell':
      return selectCell(game, s, action)
    case 'markCorrect':
      return markCorrect(game, s, action)
    case 'markWrong':
      return markWrong(game, s, action)
    case 'steal':
      return steal(game, s, action)
    case 'skip':
      return skip(game, s, action)
    case 'passTurn':
      return passTurn(game, s, action)
    case 'adjustScore':
      return adjustScore(game, s, action)
  }
}

/** Reducer puro del juego: devuelve el nuevo estado o un rechazo, sin mutar las entradas. */
export function applyAction(
  game: Game,
  state: GameState,
  action: Action,
): Result<GameState, Rejection> {
  if (action.type === 'undo') return undo(state)
  // data-model.md › tabla de acciones: terminada solo admite ajustar y deshacer
  if (state.finished && action.type !== 'adjustScore') return reject('GAME_FINISHED')
  const { history, ...before } = state
  const result = dispatch(game, before, action)
  if (!result.ok) return result
  return ok({ ...result.value, history: [...history, { action, before }] })
}
