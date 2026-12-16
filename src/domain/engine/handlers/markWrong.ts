import { ok } from '../../result'
import { reject } from '../rejections'
import { addScore, closeCell, finishAttempt } from '../turn'
import type { Handler } from './types'

export const markWrong: Handler = (game, s) => {
  const active = s.active
  if (!active) return reject('NO_ACTIVE_CELL')
  if (active.awaitingSteal) return reject('AWAITING_STEAL')
  const scored = game.settings.penalizeWrong ? addScore(s, active.responderId, -active.value) : s
  const penalized = finishAttempt(game, scored, active.responderId)
  const attempted = [...active.attempted, active.responderId]
  const canSteal = game.settings.allowSteal && game.teams.some((t) => !attempted.includes(t.id))
  if (canSteal) {
    return ok({ ...penalized, active: { ...active, attempted, awaitingSteal: true } })
  }
  return ok(closeCell(game, penalized))
}
