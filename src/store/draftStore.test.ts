import { beforeEach, describe, expect, it, vi } from 'vitest'
import { validateGame } from '../domain'
import { buildGame } from '../domain/__fixtures__/builders'
import sampleGame from '../features/editor/sampleGame.json'
import { loadDrafts } from './draftPersistence'
import { useDraftStore } from './draftStore'

const store = () => useDraftStore.getState()

describe('draftStore', () => {
  beforeEach(() => {
    localStorage.clear()
    useDraftStore.setState({
      loaded: false,
      drafts: [],
      loadProblem: null,
      saveFailed: false,
      importErrors: [],
      notice: null,
    })
  })

  it('create añade la plantilla, la guarda y devuelve su id', () => {
    const id = store().create()
    expect(store().drafts.map((d) => d.game.id)).toStrictEqual([id])
    expect(loadDrafts().drafts[0].game.id).toBe(id)
  })

  it('load recupera lo guardado y avisa de los problemas', () => {
    const id = store().create()
    useDraftStore.setState({ drafts: [] })
    store().load()
    expect(store().drafts[0].game.id).toBe(id)
    localStorage.setItem('respardy:drafts:v1', '{roto')
    store().load()
    expect(store().loadProblem).toMatch(/no se han podido leer/i)
  })

  it('update guarda, actualiza updatedAt y deja la más reciente primero', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1000)
    const a = store().create()
    vi.setSystemTime(2000)
    const b = store().create()
    expect(store().drafts.map((d) => d.game.id)).toStrictEqual([b, a])
    vi.setSystemTime(3000)
    const first = store().drafts.find((d) => d.game.id === a)!
    store().update(a, { ...first.game, title: 'Nueva' })
    expect(store().drafts.map((d) => d.game.id)).toStrictEqual([a, b])
    expect(store().drafts[0]).toMatchObject({ createdAt: 1000, updatedAt: 3000 })
    expect(loadDrafts().drafts[0].game.title).toBe('Nueva')
    vi.useRealTimers()
  })

  it('update de un id desconocido no hace nada', () => {
    store().update('nada', buildGame())
    expect(store().drafts).toStrictEqual([])
  })

  it('duplicate crea una copia independiente', () => {
    const id = store().create()
    const copy = store().duplicate(id)!
    expect(copy).not.toBe(id)
    expect(store().drafts).toHaveLength(2)
    expect(store().drafts.find((d) => d.game.id === copy)!.game.title).toMatch(/\(copia\)$/)
    expect(store().duplicate('nada')).toBeNull()
  })

  it('remove borra y guarda', () => {
    const id = store().create()
    store().remove(id)
    expect(store().drafts).toStrictEqual([])
    expect(loadDrafts().drafts).toStrictEqual([])
  })

  it('saveFailed si falla la escritura', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('lleno')
    })
    store().create()
    expect(store().saveFailed).toBe(true)
    spy.mockRestore()
    store().create()
    expect(store().saveFailed).toBe(false)
  })

  describe('importar', () => {
    it('una partida válida se añade como borrador nuevo', () => {
      const id = store().importText(JSON.stringify(buildGame({ id: 'ext' })))
      expect(id).toBe('ext')
      expect(store().drafts).toHaveLength(1)
      expect(store().importErrors).toStrictEqual([])
    })

    it('un id repetido se importa como copia con id nuevo y aviso', () => {
      store().importText(JSON.stringify(buildGame({ id: 'ext' })))
      const id = store().importText(JSON.stringify(buildGame({ id: 'ext' })))
      expect(id).not.toBe('ext')
      expect(store().drafts).toHaveLength(2)
      expect(store().notice).toMatch(/copia/i)
    })

    it('una partida inválida no añade nada y deja los errores', () => {
      expect(store().importText(JSON.stringify({ ...buildGame(), title: '' }))).toBeNull()
      expect(store().drafts).toHaveLength(0)
      expect(store().importErrors.length).toBeGreaterThan(0)
      store().dismiss()
      expect(store().importErrors).toStrictEqual([])
    })

    it('la partida de muestra se puede importar varias veces', () => {
      const a = store().importSample()
      const b = store().importSample()
      expect(a).not.toBe(b)
      expect(store().drafts).toHaveLength(2)
      expect(store().drafts[0].game.title).toBe(
        validateGame(sampleGame).ok ? 'Cumpleaños de Lucía' : '',
      )
    })
  })
})
