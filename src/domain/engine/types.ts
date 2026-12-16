// data-model.md › GameState, ActiveCell · contracts/domain-api.md

export type CellKey = string

export const cellKey = (categoryId: string, value: number): CellKey => `${categoryId}:${value}`

export interface ActiveCell {
  categoryId: string
  value: number
  /** Equipo con el turno al seleccionar la casilla (el turno avanza desde aquí al cerrar). */
  turnTeamId: string
  /** Equipo que responde ahora. */
  responderId: string
  /** Miembro designado en categorías individuales; null si no aplica. */
  member: string | null
  /** Equipos que ya han fallado en esta casilla. */
  attempted: string[]
  /** true tras un fallo con robo posible. */
  awaitingSteal: boolean
}

export interface Snapshot {
  scores: Record<string, number>
  usedCells: CellKey[]
  turnTeamId: string
  memberCursor: Record<string, number>
  active: ActiveCell | null
  finished: boolean
}

export type Action =
  | { type: 'selectCell'; categoryId: string; value: number }
  | { type: 'markCorrect' }
  | { type: 'markWrong' }
  | { type: 'steal'; teamId: string }
  | { type: 'skip' }
  | { type: 'passTurn' }
  | { type: 'adjustScore'; teamId: string; delta: number }
  | { type: 'undo' }

export interface HistoryEntry {
  action: Action
  before: Snapshot
}

export interface GameState extends Snapshot {
  history: HistoryEntry[]
}

export type RejectionCode =
  | 'GAME_FINISHED'
  | 'UNKNOWN_CELL'
  | 'CELL_USED'
  | 'ACTIVE_CELL_PRESENT'
  | 'NO_ACTIVE_CELL'
  | 'AWAITING_STEAL'
  | 'STEAL_DISABLED'
  | 'STEAL_NOT_AVAILABLE'
  | 'TEAM_ALREADY_TRIED'
  | 'UNKNOWN_TEAM'
  | 'ZERO_ADJUSTMENT'
  | 'INVALID_ADJUSTMENT'
  | 'NOTHING_TO_UNDO'

export interface Rejection {
  code: RejectionCode
  message: string
}
