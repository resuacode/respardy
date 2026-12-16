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
import exampleGame from '../features/play/exampleGame.json'
import { clearSaved, loadSaved, save } from './persistence'

interface PlayStore {
  game: Game | null
  state: GameState | null
  loadErrors: ValidationError[]
  notice: string | null
  error: string | null
  /** Valida la partida (por defecto la de ejemplo) y recupera o crea su estado. */
  init: (input?: unknown) => void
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

  init: (input = exampleGame) => {
    const result = validateGame(input)
    if (!result.ok) {
      set({ game: null, state: null, loadErrors: result.error, notice: null, error: null })
      return
    }
    const game = result.value
    const saved = loadSaved(game)
    const hadSaved = localStorage.getItem('respardy:play:v1') !== null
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
