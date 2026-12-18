import { create } from 'zustand'
import {
  applyAction,
  createInitialState,
  validateGame,
  type Action,
  type Game,
  type GameState,
  type ValidationError,
} from '../domain'
import { getQuestion } from '../domain'
import {
  INITIAL_CHALLENGE,
  NOT_A_CHALLENGE,
  NOT_JUDGING,
  applyChallengeCommand,
  type ChallengeCommand,
  type ChallengeView,
} from '../challenge/challenge'
import { INITIAL_PLAYBACK, type MediaCommand, type PlaybackView } from '../media/playback'
import { STALE_MESSAGE, type Order } from '../sync/protocol'
import { clearSaved, hasSaved, loadSaved, loadSavedGame, save } from './persistence'

export type OrderResult = { ok: true } | { ok: false; message: string }

/** Petición que la pantalla de juego entrega al reproductor (no se publica). */
export interface PlaybackRequest {
  id: number
  kind: 'play' | 'pause' | 'replay' | 'retry' | 'next'
}

const NO_MEDIA = 'La pregunta abierta no tiene contenido multimedia.'
const STEP_CHANGED = 'La pista ya ha cambiado; revisa el estado e inténtalo de nuevo.'
const LAST_STEP = 'Ya estás en la última pista.'

const activeKey = (s: GameState | null) =>
  s?.active ? `${s.active.categoryId}:${s.active.value}` : null

/** Pregunta de la casilla abierta, si es un reto. */
function activeChallenge(game: Game | null, state: GameState | null) {
  const a = state?.active
  const q = game && a ? getQuestion(game, a.categoryId, a.value) : undefined
  return q?.type === 'challenge' ? q : null
}

interface PlayStore {
  game: Game | null
  state: GameState | null
  loadErrors: ValidationError[]
  notice: string | null
  error: string | null
  /** La respuesta se muestra al público (compartido con la ventana del presentador). */
  revealed: boolean
  /** Tiempo restante y total de la pregunta abierta, volcados por el temporizador. */
  timeLeft: number | null
  timeTotal: number | null
  /** Contador que sube con cada cambio de partida, estado o `revealed`. */
  rev: number
  /** Estado de reproducción de la pregunta abierta; no sube `rev` (005). */
  playback: PlaybackView
  playbackRequest: PlaybackRequest | null
  /** Fase y actor del reto de la pregunta abierta; no sube `rev` (006). */
  challenge: ChallengeView
  /** Aplica un comando del reto (empezar, terminar, elegir quién actúa). */
  challengeCommand: (command: ChallengeCommand) => OrderResult
  /** Veces que se ha pedido «Reintentar»; el reproductor se recrea con cada una. */
  mediaAttempt: number
  /** Pide una acción de reproducción; la ejecuta el reproductor de la pantalla de juego. */
  mediaCommand: (command: MediaCommand, fromStep?: number) => OrderResult
  /** El reproductor comunica el estado real. */
  reportPlayback: (patch: Partial<PlaybackView>) => void
  reveal: () => void
  setTimeLeft: (left: number, total: number) => void
  /** Aplica una orden del presentador si `baseRev` es la revisión actual. */
  applyOrder: (order: Order, baseRev: number) => OrderResult
  /** Valida la partida y recupera o crea su estado; sin argumento, reanuda la guardada. */
  init: (input?: unknown) => void
  /** Empieza una partida nueva con esta partida, descartando lo guardado. */
  start: (input: unknown) => boolean
  /** Reanuda la partida en curso guardada (o deja `game = null`). */
  resume: () => void
  /** Aplica una acción del dominio; devuelve false si se rechaza. */
  dispatch: (action: Action) => boolean
  dismissError: () => void
  newGame: () => void
}

/** Campos que se reinician con cualquier cambio de partida o de estado. */
const fresh = (rev: number) => ({
  revealed: false,
  timeLeft: null,
  timeTotal: null,
  rev: rev + 1,
  playback: INITIAL_PLAYBACK,
  playbackRequest: null,
  mediaAttempt: 0,
  challenge: INITIAL_CHALLENGE,
})

const DISCARDED = 'La partida guardada no era válida y se ha empezado una nueva.'

export const usePlayStore = create<PlayStore>((set, get) => ({
  game: null,
  state: null,
  loadErrors: [],
  notice: null,
  error: null,
  revealed: false,
  timeLeft: null,
  timeTotal: null,
  rev: 0,
  playback: INITIAL_PLAYBACK,
  playbackRequest: null,
  mediaAttempt: 0,
  challenge: INITIAL_CHALLENGE,

  init: (input) => {
    if (input === undefined) return get().resume()
    const result = validateGame(input)
    if (!result.ok) {
      set({
        game: null,
        state: null,
        loadErrors: result.error,
        notice: null,
        error: null,
        ...fresh(get().rev),
      })
      return
    }
    const game = result.value
    const saved = loadSaved(game)
    const hadSaved = hasSaved()
    const state = saved ?? createInitialState(game)
    if (!saved) clearSaved()
    set({
      game,
      state,
      loadErrors: [],
      notice: !saved && hadSaved ? DISCARDED : null,
      error: null,
      ...fresh(get().rev),
    })
  },

  start: (input) => {
    const result = validateGame(input)
    if (!result.ok) {
      set({
        game: null,
        state: null,
        loadErrors: result.error,
        notice: null,
        error: null,
        ...fresh(get().rev),
      })
      return false
    }
    const state = createInitialState(result.value)
    save(result.value, state)
    set({
      game: result.value,
      state,
      loadErrors: [],
      notice: null,
      error: null,
      ...fresh(get().rev),
    })
    return true
  },

  resume: () => {
    const saved = loadSavedGame()
    const discarded = !saved && hasSaved()
    if (!saved) clearSaved()
    set({
      game: saved?.game ?? null,
      state: saved?.state ?? null,
      loadErrors: [],
      notice: discarded ? DISCARDED : null,
      error: null,
      ...fresh(get().rev),
    })
  },

  dispatch: (action) => {
    const { game, state } = get()
    if (!game || !state) return false
    if (
      (action.type === 'markCorrect' || action.type === 'markWrong') &&
      activeChallenge(game, state) &&
      get().challenge.phase !== 'judging'
    ) {
      set({ error: NOT_JUDGING })
      return false
    }
    const result = applyAction(game, state, action)
    if (!result.ok) {
      set({ error: result.error.message })
      return false
    }
    save(game, result.value)
    // La reproducción solo se reinicia si cambia la casilla abierta
    const keep =
      activeKey(state) === activeKey(result.value)
        ? {
            playback: get().playback,
            playbackRequest: get().playbackRequest,
            mediaAttempt: get().mediaAttempt,
            challenge: get().challenge,
          }
        : {}
    set({ state: result.value, error: null, ...fresh(get().rev), ...keep })
    return true
  },

  reveal: () => {
    const { game, state, revealed, rev, challenge } = get()
    if (!state?.active || revealed) return
    if (activeChallenge(game, state) && challenge.phase !== 'judging') return
    set({ revealed: true, rev: rev + 1 })
  },

  setTimeLeft: (timeLeft, timeTotal) => set({ timeLeft, timeTotal }),

  mediaCommand: (command, fromStep) => {
    const { game, state, playback, playbackRequest } = get()
    const active = state?.active
    const question = game && active ? getQuestion(game, active.categoryId, active.value) : null
    if (!question || !['audio', 'video', 'image'].includes(question.type))
      return { ok: false, message: NO_MEDIA }
    const id = (playbackRequest?.id ?? 0) + 1
    if (command === 'nextStep') {
      const count = question.type === 'audio' ? (question.revealSteps?.length ?? 0) : 0
      if (fromStep !== undefined && fromStep !== playback.step)
        return { ok: false, message: STEP_CHANGED }
      if (playback.step + 1 >= count) return { ok: false, message: LAST_STEP }
      set({
        playback: { ...playback, step: playback.step + 1 },
        playbackRequest: { id, kind: 'next' },
      })
      return { ok: true }
    }
    if (command === 'retry')
      set({
        playback: { ...playback, status: 'idle', error: null, blocked: false },
        playbackRequest: { id, kind: 'retry' },
        mediaAttempt: get().mediaAttempt + 1,
      })
    else set({ playbackRequest: { id, kind: command } })
    return { ok: true }
  },

  reportPlayback: (patch) => {
    const { state, playback } = get()
    if (!state?.active) return
    set({ playback: { ...playback, ...patch } })
  },

  challengeCommand: (command) => {
    const { game, state, challenge } = get()
    if (!game || !state?.active || !activeChallenge(game, state))
      return { ok: false, message: NOT_A_CHALLENGE }
    const { categoryId, responderId } = state.active
    const result = applyChallengeCommand(challenge, command, {
      individual: game.categories.find((c) => c.id === categoryId)?.mode === 'individual',
      members: game.teams.find((t) => t.id === responderId)?.members ?? [],
    })
    if (!result.ok) return result
    if (result.view !== challenge) set({ challenge: result.view })
    return { ok: true }
  },

  applyOrder: (order, baseRev) => {
    const store = get()
    if (!store.game || !store.state)
      return { ok: false, message: 'No hay ninguna partida abierta.' }
    if (baseRev !== store.rev) return { ok: false, message: STALE_MESSAGE }
    if (order.kind === 'reveal') {
      if (activeChallenge(store.game, store.state) && store.challenge.phase !== 'judging')
        return { ok: false, message: NOT_JUDGING }
      store.reveal()
      return { ok: true }
    }
    if (order.kind === 'challenge') {
      const { kind: _kind, ...command } = order
      return store.challengeCommand(command)
    }
    if (order.kind === 'media') return store.mediaCommand(order.command, order.fromStep)
    if (order.kind === 'newGame') {
      if (!store.state.finished) return { ok: false, message: 'La partida aún no ha terminado.' }
      store.newGame()
      return { ok: true }
    }
    if (store.dispatch(order.action)) return { ok: true }
    return { ok: false, message: get().error ?? 'Acción no permitida.' }
  },

  dismissError: () => set({ error: null }),

  newGame: () => {
    const { game } = get()
    if (!game) return
    clearSaved()
    set({ state: createInitialState(game), error: null, notice: null, ...fresh(get().rev) })
  },
}))
