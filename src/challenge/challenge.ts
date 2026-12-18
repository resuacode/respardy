import { z } from 'zod'

/** Estado efímero del reto de la pregunta abierta (specs/006-challenges/data-model.md). */
export const CHALLENGE_PHASES = ['preparation', 'running', 'judging'] as const
export type ChallengePhase = (typeof CHALLENGE_PHASES)[number]

export const challengeSchema = z.object({
  phase: z.enum(CHALLENGE_PHASES),
  actor: z.string().nullable(),
})
export type ChallengeView = z.infer<typeof challengeSchema>

export const INITIAL_CHALLENGE: ChallengeView = { phase: 'preparation', actor: null }

export type ChallengeCommand =
  { command: 'start' } | { command: 'finish' } | { command: 'actor'; actor: string | null }

export const NOT_A_CHALLENGE = 'La pregunta abierta no es un reto.'
export const NOT_STARTED = 'El reto aún no ha empezado.'
export const ACTOR_LOCKED = 'Ya no se puede cambiar quién actúa.'
export const ACTOR_NOT_MEMBER = 'Ese miembro no está en el equipo.'
export const ACTOR_INDIVIDUAL = 'En categorías individuales actúa el miembro del turno.'
export const NOT_JUDGING =
  'El reto aún no ha terminado: espera al fin del tiempo o pulsa «Terminar ya».'

export interface ChallengeContext {
  /** La categoría es individual: actúa el miembro del turno. */
  individual: boolean
  /** Miembros del equipo que responde. */
  members: string[]
}

export type ChallengeResult = { ok: true; view: ChallengeView } | { ok: false; message: string }

/** Aplica un comando a la vista del reto. Los repetidos son idempotentes (dos ventanas a la vez). */
export function applyChallengeCommand(
  view: ChallengeView,
  cmd: ChallengeCommand,
  ctx: ChallengeContext,
): ChallengeResult {
  switch (cmd.command) {
    case 'start':
      return { ok: true, view: view.phase === 'preparation' ? { ...view, phase: 'running' } : view }
    case 'finish':
      if (view.phase === 'preparation') return { ok: false, message: NOT_STARTED }
      return { ok: true, view: view.phase === 'running' ? { ...view, phase: 'judging' } : view }
    case 'actor':
      if (ctx.individual) return { ok: false, message: ACTOR_INDIVIDUAL }
      if (view.phase !== 'preparation') return { ok: false, message: ACTOR_LOCKED }
      if (cmd.actor !== null && !ctx.members.includes(cmd.actor))
        return { ok: false, message: ACTOR_NOT_MEMBER }
      return { ok: true, view: { ...view, actor: cmd.actor } }
  }
}
