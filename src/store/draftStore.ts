import { create } from 'zustand'
import type { Game, ValidationError } from '../domain'
import {
  alignQuestionsToRows,
  duplicateGame,
  newDraftGame,
  newId,
} from '../features/editor/draftOps'
import { parseImport } from '../features/editor/exportImport'
import sampleGame from '../features/editor/sampleGame.json'
import { loadDrafts, saveDrafts, type DraftEntry } from './draftPersistence'

interface DraftStore {
  /** `load()` ya se ha ejecutado al menos una vez. */
  loaded: boolean
  drafts: DraftEntry[]
  loadProblem: string | null
  saveFailed: boolean
  importErrors: ValidationError[]
  notice: string | null
  load: () => void
  create: () => string
  update: (id: string, game: Game) => void
  duplicate: (id: string) => string | null
  remove: (id: string) => void
  /** Importa el texto de un archivo; devuelve el id añadido o null si no es válido. */
  importText: (text: string) => string | null
  importSample: () => string
  dismiss: () => void
}

const byRecent = (drafts: DraftEntry[]) => [...drafts].sort((a, b) => b.updatedAt - a.updatedAt)

export const useDraftStore = create<DraftStore>((set, get) => {
  const commit = (drafts: DraftEntry[], extra: Partial<DraftStore> = {}) => {
    const sorted = byRecent(drafts)
    set({ drafts: sorted, saveFailed: !saveDrafts(sorted), ...extra })
  }

  const add = (game: Game): string => {
    const taken = get().drafts.some((d) => d.game.id === game.id)
    const added = taken ? { ...game, id: newId('g') } : game
    const now = Date.now()
    commit([...get().drafts, { game: added, createdAt: now, updatedAt: now }], {
      importErrors: [],
      notice: taken
        ? 'Ya había una partida con ese identificador: se ha añadido como copia.'
        : null,
    })
    return added.id
  }

  return {
    loaded: false,
    drafts: [],
    loadProblem: null,
    saveFailed: false,
    importErrors: [],
    notice: null,

    load: () => {
      const { drafts, problem } = loadDrafts()
      set({ loaded: true, drafts: byRecent(drafts), loadProblem: problem })
    },

    create: () => {
      const game = newDraftGame()
      const now = Date.now()
      commit([...get().drafts, { game, createdAt: now, updatedAt: now }])
      return game.id
    },

    update: (id, game) => {
      if (!get().drafts.some((d) => d.game.id === id)) return
      commit(
        get().drafts.map((d) => (d.game.id === id ? { ...d, game, updatedAt: Date.now() } : d)),
      )
    },

    duplicate: (id) => {
      const source = get().drafts.find((d) => d.game.id === id)
      if (!source) return null
      const game = duplicateGame(source.game)
      const now = Date.now()
      commit([...get().drafts, { game, createdAt: now, updatedAt: now }])
      return game.id
    },

    remove: (id) => commit(get().drafts.filter((d) => d.game.id !== id)),

    importText: (text) => {
      const result = parseImport(text)
      if (!result.ok) {
        set({ importErrors: result.error, notice: null })
        return null
      }
      return add(alignQuestionsToRows(result.value))
    },

    importSample: () => {
      const result = parseImport(JSON.stringify(sampleGame))
      if (!result.ok) throw new Error('La partida de muestra no es válida')
      return add(result.value)
    },

    dismiss: () => set({ importErrors: [], notice: null }),
  }
})
