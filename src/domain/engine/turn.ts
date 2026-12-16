import type { Game } from '../schema/game'
import { cellKey, type Snapshot } from './types'

/** Siguiente equipo en orden circular (data-model.md › Game.teams). */
export function nextTeamId(game: Game, teamId: string): string {
  const i = game.teams.findIndex((t) => t.id === teamId)
  return game.teams[(i + 1) % game.teams.length].id
}

export const totalCells = (game: Game) => game.categories.length * game.rows.length

/** Cierre de casilla común a acierto, fallo final y salto (data-model.md › Transiciones). */
export function closeCell(game: Game, s: Snapshot): Snapshot {
  const active = s.active!
  const usedCells = [...s.usedCells, cellKey(active.categoryId, active.value)]
  return {
    ...s,
    usedCells,
    active: null,
    turnTeamId: nextTeamId(game, active.turnTeamId),
    finished: usedCells.length === totalCells(game),
  }
}

export const addScore = (s: Snapshot, teamId: string, delta: number): Snapshot => ({
  ...s,
  scores: { ...s.scores, [teamId]: s.scores[teamId] + delta },
})

const isIndividual = (game: Game, categoryId: string) =>
  game.categories.find((c) => c.id === categoryId)?.mode === 'individual'

const membersOf = (game: Game, teamId: string) =>
  game.teams.find((t) => t.id === teamId)?.members ?? []

/** Miembro designado de un equipo para una casilla (null en categorías por equipo o sin miembros). */
export function currentMember(
  game: Game,
  s: Snapshot,
  teamId: string,
  categoryId: string,
): string | null {
  const members = membersOf(game, teamId)
  if (!isIndividual(game, categoryId) || members.length === 0) return null
  return members[s.memberCursor[teamId] % members.length]
}

/**
 * Avanza la rotación del equipo que acaba de terminar un intento en la casilla activa
 * (data-model.md › GameState.memberCursor). No hace nada fuera de categorías individuales.
 */
export function finishAttempt(game: Game, s: Snapshot, teamId: string): Snapshot {
  const members = membersOf(game, teamId)
  if (!s.active || !isIndividual(game, s.active.categoryId) || members.length === 0) return s
  return {
    ...s,
    memberCursor: { ...s.memberCursor, [teamId]: (s.memberCursor[teamId] + 1) % members.length },
  }
}
