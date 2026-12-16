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
import { STALE_MESSAGE, type Order } from '../sync/protocol'
import { clearSaved, hasSaved, loadSaved, loadSavedGame, save } from './persistence'

export type OrderResult = { ok: true } | { ok: false; message: string }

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
    const result = applyAction(game, state, action)
    if (!result.ok) {
      set({ error: result.error.message })
      return false
    }
    save(game, result.value)
    set({ state: result.value, error: null, ...fresh(get().rev) })
    return true
  },

  reveal: () => {
    const { state, revealed, rev } = get()
    if (!state?.active || revealed) return
    set({ revealed: true, rev: rev + 1 })
  },

  setTimeLeft: (timeLeft, timeTotal) => set({ timeLeft, timeTotal }),

  applyOrder: (order, baseRev) => {
    const store = get()
    if (!store.game || !store.state)
      return { ok: false, message: 'No hay ninguna partida abierta.' }
    if (baseRev !== store.rev) return { ok: false, message: STALE_MESSAGE }
    if (order.kind === 'reveal') {
      store.reveal()
      return { ok: true }
    }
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
