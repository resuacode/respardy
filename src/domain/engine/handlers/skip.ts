import { ok } from '../../result'
import { reject } from '../rejections'
import { closeCell, finishAttempt } from '../turn'
import type { Handler } from './types'

/** Cierra la casilla activa sin puntuar (FR-017). */
export const skip: Handler = (game, s) => {
  const active = s.active
  if (!active) return reject('NO_ACTIVE_CELL')
  // Con un robo pendiente nadie está respondiendo: no rota ningún miembro
  const after = active.awaitingSteal ? s : finishAttempt(game, s, active.responderId)
  return ok(closeCell(game, after))
}
