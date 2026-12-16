import type { Game } from '../../domain'
import type { ErrorMap } from './fieldUtils'

/** Pide confirmación antes de una acción destructiva. */
export type Ask = (request: { title: string; confirmLabel: string; onConfirm: () => void }) => void

export interface SectionProps {
  game: Game
  onChange: (game: Game) => void
  errors: ErrorMap
  ask: Ask
}
