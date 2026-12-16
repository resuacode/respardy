import type { Game } from '../domain'

export const DRAFTS_KEY = 'respardy:drafts:v1'
export const BACKUP_KEY = 'respardy:drafts:v1:backup'
const VERSION = 1

export interface DraftEntry {
  /** Con forma de Game; puede incumplir el esquema (es un borrador). */
  game: Game
  createdAt: number
  updatedAt: number
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function isEntry(v: unknown): v is DraftEntry {
  return (
    isRecord(v) &&
    isRecord(v.game) &&
    typeof v.game.id === 'string' &&
    typeof v.createdAt === 'number' &&
    typeof v.updatedAt === 'number'
  )
}

function backup(raw: string): void {
  try {
    if (localStorage.getItem(BACKUP_KEY) === null) localStorage.setItem(BACKUP_KEY, raw)
  } catch {
    // sin almacenamiento: no hay copia posible
  }
}

/** Carga tolerante: nunca descarta nada en silencio; el texto ilegible se copia a `BACKUP_KEY`. */
export function loadDrafts(): { drafts: DraftEntry[]; problem: string | null } {
  let raw: string | null
  try {
    raw = localStorage.getItem(DRAFTS_KEY)
  } catch {
    return { drafts: [], problem: 'No se puede leer el almacenamiento del navegador.' }
  }
  if (raw === null) return { drafts: [], problem: null }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    backup(raw)
    return {
      drafts: [],
      problem:
        'Los datos guardados no se han podido leer. Se ha conservado una copia del texto original.',
    }
  }
  if (!isRecord(parsed) || parsed.version !== VERSION || !Array.isArray(parsed.drafts)) {
    backup(raw)
    return {
      drafts: [],
      problem:
        'Los datos guardados tienen una versión desconocida. Se ha conservado una copia del texto original.',
    }
  }
  const drafts = parsed.drafts.filter(isEntry)
  const skipped = parsed.drafts.length - drafts.length
  if (skipped > 0) backup(raw)
  return {
    drafts,
    problem:
      skipped > 0
        ? `${skipped} ${skipped === 1 ? 'partida guardada no se ha podido leer y se ha omitido' : 'partidas guardadas no se han podido leer y se han omitido'}.`
        : null,
  }
}

/** Devuelve false si el almacenamiento falla (lleno o bloqueado). */
export function saveDrafts(drafts: DraftEntry[]): boolean {
  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify({ version: VERSION, drafts }))
    return true
  } catch {
    return false
  }
}
