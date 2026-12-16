import { ok, type Result } from '../../result'
import { reject } from '../rejections'
import type { GameState, Rejection } from '../types'

/** Restaura el estado previo a la última acción aceptada (FR-020, research R5). */
export function undo(state: GameState): Result<GameState, Rejection> {
  const last = state.history[state.history.length - 1]
  if (!last) return reject('NOTHING_TO_UNDO')
  return ok({ ...last.before, history: state.history.slice(0, -1) })
}
