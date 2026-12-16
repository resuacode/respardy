import type { Result } from '../../result'
import type { Game } from '../../schema/game'
import type { Action, Rejection, Snapshot } from '../types'

export type Handler<A extends Action = Action> = (
  game: Game,
  s: Snapshot,
  action: A,
) => Result<Snapshot, Rejection>
