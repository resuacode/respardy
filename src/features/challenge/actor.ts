import { getResponder, type Game, type GameState } from '../../domain'
import type { ChallengeView } from '../../challenge/challenge'

export interface ChallengeWho {
  /** «Ana (Equipo A)» o «Equipo A»; null si se espera un robo. */
  text: string | null
  /** Miembros elegibles (solo categorías colectivas con miembros). */
  members: string[]
}

/** Quién actúa: el miembro del turno (individual), el elegido o el equipo (colectiva). */
export function getChallengeWho(game: Game, state: GameState, view: ChallengeView): ChallengeWho {
  const responder = getResponder(state)
  const team = game.teams.find((t) => t.id === responder?.teamId)
  if (!responder || !team) return { text: null, members: [] }
  const individual =
    game.categories.find((c) => c.id === state.active?.categoryId)?.mode === 'individual'
  const name = responder.member ?? view.actor
  return {
    text: name ? `${name} (${team.name})` : team.name,
    members: individual ? [] : (team.members ?? []),
  }
}
