import { ok } from '../../result'
import { reject } from '../rejections'
import { nextTeamId } from '../turn'
import type { Handler } from './types'

/** Pasa el turno manualmente al siguiente equipo (FR-018). */
export const passTurn: Handler = (game, s) => {
  if (s.active) return reject('ACTIVE_CELL_PRESENT')
  return ok({ ...s, turnTeamId: nextTeamId(game, s.turnTeamId) })
}
