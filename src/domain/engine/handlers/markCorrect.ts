import { ok } from '../../result'
import { reject } from '../rejections'
import { addScore, closeCell, finishAttempt } from '../turn'
import type { Handler } from './types'

export const markCorrect: Handler = (game, s) => {
  const active = s.active
  if (!active) return reject('NO_ACTIVE_CELL')
  if (active.awaitingSteal) return reject('AWAITING_STEAL')
  const scored = addScore(s, active.responderId, active.value)
  return ok(closeCell(game, finishAttempt(game, scored, active.responderId)))
}
