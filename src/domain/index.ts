// API pública del dominio (contracts/domain-api.md). Lo que no se exporta aquí es interno.
export type { Result } from './result'

export type { Bank } from './schema/bank'
export type { Category, Game, Settings } from './schema/game'
export type { Media } from './schema/media'
export type { Question, QuestionType } from './schema/question'
export type { Team } from './schema/team'
export { validateBank, validateGame, type ValidationError } from './schema/validate'

export { applyAction } from './engine/applyAction'
export { createInitialState } from './engine/initialState'
export {
  canUndo,
  getQuestion,
  getRanking,
  getResponder,
  getStealCandidates,
  isCellUsed,
  type RankingEntry,
} from './engine/selectors'
export type {
  Action,
  ActiveCell,
  GameState,
  HistoryEntry,
  Rejection,
  RejectionCode,
} from './engine/types'
