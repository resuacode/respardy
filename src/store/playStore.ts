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
import { clearSaved, hasSaved, loadSaved, loadSavedGame, save } from './persistence'

interface PlayStore {
  game: Game | null
  state: GameState | null
  loadErrors: ValidationError[]
  notice: string | null
  error: string | null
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

const DISCARDED = 'La partida guardada no era válida y se ha empezado una nueva.'

export const usePlayStore = create<PlayStore>((set, get) => ({
  game: null,
  state: null,
  loadErrors: [],
  notice: null,
  error: null,

  init: (input) => {
    if (input === undefined) return get().resume()
    const result = validateGame(input)
    if (!result.ok) {
      set({ game: null, state: null, loadErrors: result.error, notice: null, error: null })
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
    })
  },

  start: (input) => {
    const result = validateGame(input)
    if (!result.ok) {
      set({ game: null, state: null, loadErrors: result.error, notice: null, error: null })
      return false
    }
    const state = createInitialState(result.value)
    save(result.value, state)
    set({ game: result.value, state, loadErrors: [], notice: null, error: null })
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
    set({ state: result.value, error: null })
    return true
  },

  dismissError: () => set({ error: null }),

  newGame: () => {
    const { game } = get()
    if (!game) return
    clearSaved()
    set({ state: createInitialState(game), error: null, notice: null })
  },
}))
