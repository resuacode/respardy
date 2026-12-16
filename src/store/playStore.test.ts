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

describe('playStore: revelada, tiempo y órdenes (004)', () => {
  beforeEach(() => resetPlay())
  const open = () => {
    usePlayStore.getState().start(buildGame())
    usePlayStore.getState().dispatch(select)
  }

  it('reveal() marca la respuesta como revelada solo con una pregunta abierta', () => {
    usePlayStore.getState().start(buildGame())
    usePlayStore.getState().reveal()
    expect(usePlayStore.getState().revealed).toBe(false)
    usePlayStore.getState().dispatch(select)
    usePlayStore.getState().reveal()
    expect(usePlayStore.getState().revealed).toBe(true)
  })

  it('cualquier acción aplicada, start, resume y newGame reinician revealed', () => {
    open()
    usePlayStore.getState().reveal()
    usePlayStore.getState().dispatch({ type: 'markCorrect' })
    expect(usePlayStore.getState().revealed).toBe(false)
    usePlayStore.getState().dispatch(select)
    usePlayStore.getState().reveal()
    usePlayStore.getState().resume()
    expect(usePlayStore.getState().revealed).toBe(false)
  })

  it('rev sube con cada cambio de partida, estado o revelada, pero no con el tiempo', () => {
    usePlayStore.getState().start(buildGame())
    const r0 = usePlayStore.getState().rev
    usePlayStore.getState().dispatch(select)
    const r1 = usePlayStore.getState().rev
    expect(r1).toBeGreaterThan(r0)
    usePlayStore.getState().reveal()
    const r2 = usePlayStore.getState().rev
    expect(r2).toBeGreaterThan(r1)
    usePlayStore.getState().setTimeLeft(10, 30)
    expect(usePlayStore.getState().rev).toBe(r2)
    expect(usePlayStore.getState()).toMatchObject({ timeLeft: 10, timeTotal: 30 })
    usePlayStore.getState().dispatch({ type: 'skip' })
    expect(usePlayStore.getState()).toMatchObject({ timeLeft: null, timeTotal: null })
  })

  it('applyOrder aplica acciones, reveal y newGame con la revisión correcta', () => {
    open()
    const s = () => usePlayStore.getState()
    expect(s().applyOrder({ kind: 'reveal' }, s().rev)).toEqual({ ok: true })
    expect(s().revealed).toBe(true)
    expect(s().applyOrder({ kind: 'action', action: { type: 'markCorrect' } }, s().rev)).toEqual({
      ok: true,
    })
    expect(s().state?.scores.a).toBe(100)
  })

  it('applyOrder rechaza una revisión obsoleta sin aplicar nada', () => {
    open()
    const old = usePlayStore.getState().rev - 1
    const res = usePlayStore
      .getState()
      .applyOrder({ kind: 'action', action: { type: 'markCorrect' } }, old)
    expect(res).toEqual({ ok: false, message: expect.stringContaining('La partida ha cambiado') })
    expect(usePlayStore.getState().state?.scores.a).toBe(0)
  })

  it('applyOrder devuelve el mensaje del dominio si rechaza la acción', () => {
    usePlayStore.getState().start(buildGame())
    const res = usePlayStore
      .getState()
      .applyOrder({ kind: 'action', action: { type: 'markCorrect' } }, usePlayStore.getState().rev)
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.message.length).toBeGreaterThan(0)
  })

  it('applyOrder newGame solo con la partida terminada', () => {
    open()
    const s = () => usePlayStore.getState()
    expect(s().applyOrder({ kind: 'newGame' }, s().rev).ok).toBe(false)
    usePlayStore.setState({ state: { ...s().state!, finished: true, active: null } })
    expect(s().applyOrder({ kind: 'newGame' }, s().rev)).toEqual({ ok: true })
    expect(s().state?.finished).toBe(false)
  })

  it('applyOrder sin partida cargada se rechaza', () => {
    expect(usePlayStore.getState().applyOrder({ kind: 'reveal' }, 0).ok).toBe(false)
  })
})
