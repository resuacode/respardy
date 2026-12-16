import type { Game } from '../schema/game'
import type { Question } from '../schema/question'
import { cellKey, type GameState } from './types'

export function getQuestion(game: Game, categoryId: string, value: number): Question | undefined {
  return game.categories.find((c) => c.id === categoryId)?.questions.find((q) => q.points === value)
}

export const isCellUsed = (state: GameState, categoryId: string, value: number): boolean =>
  state.usedCells.includes(cellKey(categoryId, value))

/** Quién responde la casilla activa (null si no hay casilla o se espera un robo). */
export function getResponder(state: GameState): { teamId: string; member: string | null } | null {
  const a = state.active
  if (!a || a.awaitingSteal) return null
  return { teamId: a.responderId, member: a.member }
}

/** Equipos que aún pueden robar la casilla activa (vacío si no se espera un robo). */
export function getStealCandidates(game: Game, state: GameState): string[] {
  const a = state.active
  if (!a || !a.awaitingSteal) return []
  return game.teams.map((t) => t.id).filter((id) => !a.attempted.includes(id))
}

export const canUndo = (state: GameState): boolean => state.history.length > 0

export interface RankingEntry {
  teamId: string
  name: string
  score: number
  position: number
}

/**
 * Clasificación por puntuación descendente. Los empates comparten puesto (1, 1, 3) y
 * se presentan en el orden original de data-model.md › Game.teams (FR-023).
 */
export function getRanking(game: Game, state: GameState): RankingEntry[] {
  const sorted = game.teams
    .map((t, index) => ({ teamId: t.id, name: t.name, score: state.scores[t.id], index }))
    .sort((x, y) => y.score - x.score || x.index - y.index)
  return sorted.map(({ teamId, name, score }) => ({
    teamId,
    name,
    score,
    position: sorted.findIndex((e) => e.score === score) + 1,
  }))
}
