import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../domain/__fixtures__/builders'
import { resetPlay } from '../features/play/testUtils'
import { loadSaved } from './persistence'
import { usePlayStore } from './playStore'

const select = { type: 'selectCell', categoryId: 'c1', value: 100 } as const

describe('playStore', () => {
  beforeEach(() => resetPlay())

  it('init valida la partida y crea el estado inicial', () => {
    usePlayStore.getState().init(buildGame())
    const s = usePlayStore.getState()
    expect(s.game?.id).toBe('test')
    expect(s.state?.scores).toEqual({ a: 0, b: 0 })
  })

  it('init sin argumentos reanuda la partida guardada o deja game = null', () => {
    usePlayStore.getState().init()
    expect(usePlayStore.getState().game).toBeNull()
    expect(usePlayStore.getState().loadErrors).toEqual([])
    usePlayStore.getState().start(buildGame())
    usePlayStore.getState().dispatch(select)
    usePlayStore.setState({ game: null, state: null })
    usePlayStore.getState().init()
    expect(usePlayStore.getState().game?.id).toBe('test')
    expect(usePlayStore.getState().state?.active).not.toBeNull()
  })

  it('start valida, descarta lo guardado y guarda el estado inicial', () => {
    usePlayStore.getState().init(buildGame())
    usePlayStore.getState().dispatch(select)
    expect(usePlayStore.getState().start(buildGame({ id: 'otra', title: 'Otra' }))).toBe(true)
    const s = usePlayStore.getState()
    expect(s.game?.title).toBe('Otra')
    expect(s.state?.active).toBeNull()
    expect(loadSaved(buildGame({ id: 'otra' }))).not.toBeNull()
    expect(loadSaved(buildGame())).toBeNull()
  })

  it('start con una partida inválida devuelve false y rellena loadErrors', () => {
    expect(usePlayStore.getState().start({ schemaVersion: 1 })).toBe(false)
    expect(usePlayStore.getState().loadErrors.length).toBeGreaterThan(0)
  })

  it('resume sin nada guardado deja game = null', () => {
    usePlayStore.getState().resume()
    expect(usePlayStore.getState().game).toBeNull()
  })

  it('init con una partida inválida rellena loadErrors', () => {
    usePlayStore.getState().init({ schemaVersion: 1 })
    const s = usePlayStore.getState()
    expect(s.game).toBeNull()
    expect(s.loadErrors.length).toBeGreaterThan(0)
  })

  it('dispatch correcto actualiza, guarda y limpia el error', () => {
    const store = usePlayStore.getState()
    store.init(buildGame())
    expect(usePlayStore.getState().dispatch(select)).toBe(true)
    expect(usePlayStore.getState().state?.active?.categoryId).toBe('c1')
    expect(loadSaved(buildGame())?.active?.categoryId).toBe('c1')
    expect(usePlayStore.getState().error).toBeNull()
  })

  it('dispatch rechazado guarda el mensaje y no cambia el estado', () => {
    usePlayStore.getState().init(buildGame())
    const before = usePlayStore.getState().state
    expect(usePlayStore.getState().dispatch({ type: 'markCorrect' })).toBe(false)
    expect(usePlayStore.getState().state).toBe(before)
    expect(usePlayStore.getState().error).toMatch(/casilla/i)
    usePlayStore.getState().dismissError()
    expect(usePlayStore.getState().error).toBeNull()
  })

  it('init recupera el estado guardado y avisa si lo descarta', () => {
    usePlayStore.getState().init(buildGame())
    usePlayStore.getState().dispatch(select)
    usePlayStore.getState().init(buildGame())
    expect(usePlayStore.getState().state?.active).not.toBeNull()
    localStorage.setItem('respardy:play:v2', '{roto')
    usePlayStore.getState().init(buildGame())
    expect(usePlayStore.getState().state?.active).toBeNull()
    expect(usePlayStore.getState().notice).toMatch(/guardada/i)
  })

  it('newGame reinicia y borra lo guardado', () => {
    usePlayStore.getState().init(buildGame())
    usePlayStore.getState().dispatch(select)
    usePlayStore.getState().newGame()
    expect(usePlayStore.getState().state?.active).toBeNull()
    expect(loadSaved(buildGame())).toBeNull()
  })
})
