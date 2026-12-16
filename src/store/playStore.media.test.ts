import { beforeEach, describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion } from '../domain/__fixtures__/builders'
import type { Game } from '../domain'
import { resetPlay } from '../features/play/testUtils'
import { STALE_MESSAGE } from '../sync/protocol'
import { usePlayStore } from './playStore'

const select = { type: 'selectCell', categoryId: 'c1', value: 100 } as const

function mediaGame(): Game {
  const c1 = buildCategory('c1', [100, 200])
  c1.questions[0] = buildQuestion(100, {
    type: 'audio',
    media: { kind: 'file', src: 'media/a.wav', start: 1, end: 9 },
    revealSteps: [3, 5, 7],
  } as never)
  c1.questions[1] = buildQuestion(200, { type: 'image', src: 'media/i.svg' } as never)
  return buildGame({ categories: [c1, buildCategory('c2')] })
}

const store = () => usePlayStore.getState()

describe('playStore · reproducción multimedia', () => {
  beforeEach(() => {
    resetPlay()
    store().start(mediaGame())
  })

  it('arranca en idle, pista 0, sin petición', () => {
    expect(store().playback).toEqual({ status: 'idle', step: 0, blocked: false, error: null })
    expect(store().playbackRequest).toBeNull()
  })

  it('mediaCommand sin pregunta abierta o con una pregunta no multimedia se rechaza', () => {
    expect(store().mediaCommand('play')).toEqual({
      ok: false,
      message: 'La pregunta abierta no tiene contenido multimedia.',
    })
    store().dispatch({ type: 'selectCell', categoryId: 'c2', value: 100 })
    expect(store().mediaCommand('play').ok).toBe(false)
  })

  it('play, pause, replay y retry crean peticiones crecientes sin subir rev', () => {
    store().dispatch(select)
    const rev = store().rev
    const ids: number[] = []
    for (const [cmd, kind] of [
      ['play', 'play'],
      ['pause', 'pause'],
      ['replay', 'replay'],
      ['retry', 'retry'],
    ] as const) {
      expect(store().mediaCommand(cmd)).toEqual({ ok: true })
      expect(store().playbackRequest?.kind).toBe(kind)
      ids.push(store().playbackRequest!.id)
    }
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
    expect(new Set(ids).size).toBe(4)
    expect(store().rev).toBe(rev)
  })

  it('nextStep sube la pista y pide continuar; se rechaza en la última o con fromStep distinto', () => {
    store().dispatch(select)
    expect(store().mediaCommand('nextStep', 0)).toEqual({ ok: true })
    expect(store().playback.step).toBe(1)
    expect(store().playbackRequest?.kind).toBe('next')
    expect(store().mediaCommand('nextStep', 0)).toEqual({
      ok: false,
      message: 'La pista ya ha cambiado; revisa el estado e inténtalo de nuevo.',
    })
    expect(store().playback.step).toBe(1)
    expect(store().mediaCommand('nextStep', 1).ok).toBe(true)
    expect(store().mediaCommand('nextStep', 2)).toEqual({
      ok: false,
      message: 'Ya estás en la última pista.',
    })
    expect(store().playback.step).toBe(2)
  })

  it('reportPlayback guarda estado, bloqueo y error', () => {
    store().dispatch(select)
    store().reportPlayback({ status: 'paused', blocked: true })
    expect(store().playback).toMatchObject({ status: 'paused', blocked: true })
    store().reportPlayback({ status: 'error', error: 'Fallo' })
    expect(store().playback).toMatchObject({ status: 'error', error: 'Fallo' })
  })

  it('retry limpia el error y cuenta el reintento', () => {
    store().dispatch(select)
    store().reportPlayback({ status: 'error', error: 'Fallo' })
    store().mediaCommand('retry')
    expect(store().playback).toMatchObject({ status: 'idle', error: null })
    expect(store().mediaAttempt).toBe(1)
  })

  it('reportPlayback sin pregunta abierta se ignora', () => {
    store().reportPlayback({ status: 'playing' })
    expect(store().playback.status).toBe('idle')
  })

  it('se reinicia al cambiar la casilla activa, resolverla, deshacer y en init/start/resume/newGame', () => {
    store().dispatch(select)
    store().mediaCommand('nextStep', 0)
    store().reportPlayback({ status: 'playing' })
    store().dispatch({ type: 'skip' })
    expect(store().playback).toMatchObject({ status: 'idle', step: 0 })
    expect(store().playbackRequest).toBeNull()

    store().dispatch({ type: 'selectCell', categoryId: 'c1', value: 200 })
    store().reportPlayback({ status: 'error', error: 'x' })
    store().dispatch({ type: 'undo' })
    expect(store().playback.status).toBe('idle')

    for (const reset of [
      () => store().start(mediaGame()),
      () => store().init(mediaGame()),
      () => store().resume(),
      () => store().newGame(),
    ]) {
      store().start(mediaGame())
      store().dispatch(select)
      store().reportPlayback({ status: 'playing' })
      reset()
      expect(store().playback.status).toBe('idle')
    }
  })

  it('no se reinicia con ajuste de puntos, pasar turno, el fallo que abre el robo ni revelar', () => {
    store().dispatch(select)
    store().reportPlayback({ status: 'playing' })
    store().dispatch({ type: 'adjustScore', teamId: 'a', delta: 10 })
    store().dispatch({ type: 'passTurn' })
    store().reveal()
    expect(store().playback.status).toBe('playing')
  })

  it('tampoco con el fallo que abre el robo', () => {
    store().start({ ...mediaGame(), settings: { allowSteal: true } })
    store().dispatch(select)
    store().reportPlayback({ status: 'playing' })
    store().dispatch({ type: 'markWrong' })
    expect(store().state?.active?.awaitingSteal).toBe(true)
    expect(store().playback.status).toBe('playing')
  })

  it('applyOrder admite media con baseRev y rechaza la obsoleta', () => {
    store().dispatch(select)
    const { rev } = store()
    expect(store().applyOrder({ kind: 'media', command: 'play' }, rev)).toEqual({ ok: true })
    expect(store().playbackRequest?.kind).toBe('play')
    expect(store().applyOrder({ kind: 'media', command: 'pause' }, rev - 1)).toEqual({
      ok: false,
      message: STALE_MESSAGE,
    })
    expect(store().playbackRequest?.kind).toBe('play')
    expect(store().applyOrder({ kind: 'media', command: 'nextStep', fromStep: 0 }, rev).ok).toBe(
      true,
    )
    expect(store().playback.step).toBe(1)
  })
})
