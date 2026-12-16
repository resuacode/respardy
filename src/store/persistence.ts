import type { Game, GameState } from '../domain'

export const STORAGE_KEY = 'respardy:play:v1'
const VERSION = 1

interface SavedGame {
  version: typeof VERSION
  gameId: string
  state: GameState
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** Comprobación mínima de forma: el motor asume un estado coherente con la partida. */
function isStateFor(game: Game, state: unknown): state is GameState {
  if (!isRecord(state)) return false
  const { scores, history, turnTeamId, usedCells } = state
  if (!isRecord(scores) || !Array.isArray(history) || !Array.isArray(usedCells)) return false
  if (!game.teams.every((t) => Number.isFinite(scores[t.id]))) return false
  return typeof turnTeamId === 'string' && game.teams.some((t) => t.id === turnTeamId)
}

/** Devuelve el estado guardado de esta partida, o null si falta o no es utilizable. */
export function loadSaved(game: Game): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return null
    const saved: unknown = JSON.parse(raw)
    if (!isRecord(saved) || saved.version !== VERSION || saved.gameId !== game.id) return null
    return isStateFor(game, saved.state) ? saved.state : null
  } catch {
    return null
  }
}

export function save(game: Game, state: GameState): void {
  const saved: SavedGame = { version: VERSION, gameId: game.id, state }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch {
    // Almacenamiento lleno o bloqueado: la partida sigue funcionando sin guardarse
  }
}

export function clearSaved(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // sin almacenamiento: nada que borrar
  }
}
