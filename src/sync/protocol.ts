import { z } from 'zod'
import type { Action, Game, GameState } from '../domain'
import { challengeSchema, type ChallengeCommand, type ChallengeView } from '../challenge/challenge'
import {
  MEDIA_COMMANDS,
  playbackSchema,
  type MediaCommand,
  type PlaybackView,
} from '../media/playback'

/** Contrato en specs/004-presenter-window/contracts/sync-protocol.md */
export const CHANNEL_NAME = 'respardy:sync:v1'
export const WHOIS_MS = 300
export const HEARTBEAT_MS = 2000
export const DISCONNECT_MS = 5000
export const STALE_MESSAGE = 'La partida ha cambiado; revisa el estado e inténtalo de nuevo.'

const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('selectCell'), categoryId: z.string(), value: z.number() }),
  z.object({ type: z.literal('markCorrect') }),
  z.object({ type: z.literal('markWrong') }),
  z.object({ type: z.literal('steal'), teamId: z.string() }),
  z.object({ type: z.literal('skip') }),
  z.object({ type: z.literal('passTurn') }),
  z.object({ type: z.literal('adjustScore'), teamId: z.string(), delta: z.number().int() }),
  z.object({ type: z.literal('undo') }),
])

const orderSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('action'), action: actionSchema }),
  z.object({ kind: z.literal('reveal') }),
  z.object({ kind: z.literal('newGame') }),
  z.object({
    kind: z.literal('media'),
    command: z.enum(MEDIA_COMMANDS),
    fromStep: z.number().int().optional(),
  }),
  z
    .object({
      kind: z.literal('challenge'),
      command: z.enum(['start', 'finish', 'actor']),
      actor: z.string().nullable().optional(),
    })
    .refine((o) => o.command !== 'actor' || o.actor !== undefined, {
      message: 'La orden actor necesita un miembro o null',
    }),
])

export type Order =
  | { kind: 'action'; action: Action }
  | { kind: 'reveal' }
  | { kind: 'newGame' }
  | { kind: 'media'; command: MediaCommand; fromStep?: number }
  | ({ kind: 'challenge' } & ChallengeCommand)

const idMessage = (t: 'whois' | 'leader' | 'takeover' | 'hello' | 'bye') =>
  z.object({ t: z.literal(t), id: z.string() })

const messageSchema = z.discriminatedUnion('t', [
  idMessage('whois'),
  idMessage('leader'),
  idMessage('takeover'),
  idMessage('hello'),
  idMessage('bye'),
  z.object({
    t: z.literal('snapshot'),
    leaderId: z.string(),
    rev: z.number().int(),
    // La forma de la partida y del estado la garantiza el líder (que ya las validó)
    game: z.looseObject({}).nullable(),
    state: z.looseObject({}).nullable(),
    revealed: z.boolean(),
    timeLeft: z.number().nullable(),
    timeTotal: z.number().nullable(),
    playback: playbackSchema.nullable().default(null),
    challenge: challengeSchema.nullable().default(null),
  }),
  z.object({
    t: z.literal('order'),
    id: z.string(),
    orderId: z.string(),
    baseRev: z.number().int(),
    order: orderSchema,
  }),
  z.object({ t: z.literal('reject'), orderId: z.string(), message: z.string() }),
])

export interface Snapshot {
  rev: number
  game: Game | null
  state: GameState | null
  revealed: boolean
  timeLeft: number | null
  timeTotal: number | null
  /** Estado de reproducción de la pregunta multimedia abierta (005). */
  playback: PlaybackView | null
  /** Estado del reto de la pregunta abierta (006). */
  challenge: ChallengeView | null
}

export type Message =
  | { t: 'whois' | 'leader' | 'takeover' | 'hello' | 'bye'; id: string }
  | ({ t: 'snapshot'; leaderId: string } & Snapshot)
  | { t: 'order'; id: string; orderId: string; baseRev: number; order: Order }
  | { t: 'reject'; orderId: string; message: string }

/** Valida un mensaje recibido del canal; devuelve `null` si no cumple el contrato. */
export function parseMessage(data: unknown): Message | null {
  const r = messageSchema.safeParse(data)
  return r.success ? (r.data as unknown as Message) : null
}

export function parseOrder(data: unknown): Order | null {
  const r = orderSchema.safeParse(data)
  return r.success ? (r.data as Order) : null
}

/** Identificador aleatorio de ventana u orden. */
export function newId(): string {
  return Math.random().toString(36).slice(2, 10)
}
