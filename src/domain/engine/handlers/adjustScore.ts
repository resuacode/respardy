import { ok } from '../../result'
import { reject } from '../rejections'
import { addScore } from '../turn'
import type { Handler } from './types'

/** Ajuste manual de puntuación, permitido en cualquier momento (FR-019). */
export const adjustScore: Handler<{ type: 'adjustScore'; teamId: string; delta: number }> = (
  game,
  s,
  { teamId, delta },
) => {
  if (!game.teams.some((t) => t.id === teamId)) return reject('UNKNOWN_TEAM')
  if (!Number.isInteger(delta)) return reject('INVALID_ADJUSTMENT')
  if (delta === 0) return reject('ZERO_ADJUSTMENT')
  return ok(addScore(s, teamId, delta))
}
