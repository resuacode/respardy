import { ok } from '../../result'
import { reject } from '../rejections'
import { currentMember } from '../turn'
import { cellKey } from '../types'
import type { Handler } from './types'

export const selectCell: Handler<{ type: 'selectCell'; categoryId: string; value: number }> = (
  game,
  s,
  { categoryId, value },
) => {
  if (s.active) return reject('ACTIVE_CELL_PRESENT')
  const category = game.categories.find((c) => c.id === categoryId)
  if (!category || !game.rows.includes(value)) return reject('UNKNOWN_CELL')
  if (s.usedCells.includes(cellKey(categoryId, value))) return reject('CELL_USED')
  return ok({
    ...s,
    active: {
      categoryId,
      value,
      turnTeamId: s.turnTeamId,
      responderId: s.turnTeamId,
      member: currentMember(game, s, s.turnTeamId, categoryId),
      attempted: [],
      awaitingSteal: false,
    },
  })
}
