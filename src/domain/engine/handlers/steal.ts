import { ok } from '../../result'
import { reject } from '../rejections'
import { currentMember } from '../turn'
import type { Handler } from './types'

export const steal: Handler<{ type: 'steal'; teamId: string }> = (game, s, { teamId }) => {
  if (!game.settings.allowSteal) return reject('STEAL_DISABLED')
  const active = s.active
  if (!active) return reject('NO_ACTIVE_CELL')
  if (!game.teams.some((t) => t.id === teamId)) return reject('UNKNOWN_TEAM')
  if (!active.awaitingSteal) return reject('STEAL_NOT_AVAILABLE')
  if (active.attempted.includes(teamId)) return reject('TEAM_ALREADY_TRIED')
  return ok({
    ...s,
    active: {
      ...active,
      responderId: teamId,
      member: currentMember(game, s, teamId, active.categoryId),
      awaitingSteal: false,
    },
  })
}
