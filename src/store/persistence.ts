import { validateGame, type Game, type GameState } from '../domain'
import sampleGame from '../features/editor/sampleGame.json'

export const STORAGE_KEY = 'respardy:play:v2'
const LEGACY_KEY = 'respardy:play:v1'
const VERSION = 2

interface SavedGame {
  version: typeof VERSION
  game: Game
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

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

/** La v1 solo guardaba el estado del ejemplo; se adopta si era el del ejemplo y se borra. */
function migrateLegacy(): void {
  const legacy = read(LEGACY_KEY)
  try {
    localStorage.removeItem(LEGACY_KEY)
  } catch {
    // sin almacenamiento: nada que borrar
  }
  if (!isRecord(legacy) || legacy.version !== 1) return
  const sample = validateGame(sampleGame)
  if (sample.ok && legacy.gameId === sample.value.id && isStateFor(sample.value, legacy.state)) {
    save(sample.value, legacy.state)
  }
}

/** Devuelve la partida en curso (instantánea y estado), o null si falta o no es utilizable. */
export function loadSavedGame(): { game: Game; state: GameState } | null {
  if (localStorage.getItem(LEGACY_KEY) !== null) migrateLegacy()
  const saved = read(STORAGE_KEY)
  if (!isRecord(saved) || saved.version !== VERSION) return null
  const result = validateGame(saved.game)
  if (!result.ok || !isStateFor(result.value, saved.state)) return null
  return { game: result.value, state: saved.state }
}

/** Devuelve el estado guardado de esta partida, o null si falta, no es utilizable o es de otra. */
export function loadSaved(game: Game): GameState | null {
  const saved = loadSavedGame()
  return saved && saved.game.id === game.id ? saved.state : null
}

/** Hay algo guardado (utilizable o no). */
export function hasSaved(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null || localStorage.getItem(LEGACY_KEY) !== null
  } catch {
    return false
  }
}

export function save(game: Game, state: GameState): void {
  const saved: SavedGame = { version: VERSION, game, state }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch {
    // Almacenamiento lleno o bloqueado: la partida sigue funcionando sin guardarse
  }
}

export function clearSaved(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(LEGACY_KEY)
  } catch {
    // sin almacenamiento: nada que borrar
  }
}
