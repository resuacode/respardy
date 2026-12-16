import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createClipController } from './controller'
import type { Clip } from './clip'
import { createFakeEngine, type FakeEngine } from './testUtils'
import type { PlaybackView } from './playback'

function setup(initial: Clip = { start: 2, limit: 6, stepCount: 0 }) {
  let clip = initial
  const reports: Partial<PlaybackView>[] = []
  let engine!: FakeEngine
  engine = createFakeEngine({
    onEnded: () => controller.handleNativeEnd(),
    onError: () => undefined,
  })
  const controller = createClipController({
    engine,
    getClip: () => clip,
    report: (p) => reports.push(p),
  })
  return {
    engine,
    controller,
    reports,
    last: () => reports.at(-1),
    setClip: (c: Clip) => void (clip = c),
  }
}

describe('createClipController', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('desde idle salta al inicio y suena', async () => {
    const { engine, controller, last } = setup()
    await controller.play()
    expect(engine.calls).toEqual(['seek:2', 'play'])
    expect(last()).toEqual({ status: 'playing', blocked: false })
  })

  it('se detiene al alcanzar el límite (consulta cada 100 ms) y pasa a ended', async () => {
    const { engine, controller, last } = setup()
    await controller.play()
    engine.setTime(5.9)
    vi.advanceTimersByTime(100)
    expect(last()?.status).toBe('playing')
    engine.setTime(6.05)
    vi.advanceTimersByTime(100)
    expect(engine.calls.at(-1)).toBe('pause')
    expect(last()).toEqual({ status: 'ended' })
    // el bucle se ha parado
    const n = engine.calls.length
    vi.advanceTimersByTime(1000)
    expect(engine.calls).toHaveLength(n)
  })

  it('pausar y volver a reproducir continúa sin saltar al inicio', async () => {
    const { engine, controller, last } = setup()
    await controller.play()
    engine.setTime(3)
    controller.pause()
    expect(last()).toEqual({ status: 'paused' })
    await controller.play()
    expect(engine.calls.filter((c) => c.startsWith('seek'))).toEqual(['seek:2'])
  })

  it('reproducir tras ended vuelve a empezar; replay salta siempre al inicio', async () => {
    const { engine, controller } = setup()
    await controller.play()
    engine.setTime(6)
    vi.advanceTimersByTime(100)
    await controller.play()
    expect(engine.calls.filter((c) => c.startsWith('seek'))).toEqual(['seek:2', 'seek:2'])
    engine.setTime(4)
    await controller.replay()
    expect(engine.calls.filter((c) => c.startsWith('seek'))).toEqual(['seek:2', 'seek:2', 'seek:2'])
  })

  it('extend continúa desde donde terminó si estaba ended', async () => {
    const { engine, controller, setClip, last } = setup({ start: 2, limit: 4, stepCount: 3 })
    await controller.play()
    engine.setTime(4)
    vi.advanceTimersByTime(100)
    expect(last()).toEqual({ status: 'ended' })
    setClip({ start: 2, limit: 8, stepCount: 3 })
    await controller.extend()
    expect(engine.calls.filter((c) => c.startsWith('seek'))).toEqual(['seek:2'])
    expect(last()).toEqual({ status: 'playing', blocked: false })
    engine.setTime(8)
    vi.advanceTimersByTime(100)
    expect(last()).toEqual({ status: 'ended' })
  })

  it('extend solo cambia el límite si estaba en idle o en pausa', async () => {
    const { engine, controller, setClip, reports } = setup()
    setClip({ start: 2, limit: 9, stepCount: 3 })
    await controller.extend()
    expect(engine.calls).toEqual([])
    expect(reports).toEqual([])
    await controller.play()
    controller.pause()
    setClip({ start: 2, limit: 10, stepCount: 3 })
    await controller.extend()
    expect(engine.calls.at(-1)).toBe('pause')
  })

  it('con el límite ya superado al ampliarlo en curso sigue sonando hasta el nuevo límite', async () => {
    const { engine, controller, setClip, last } = setup()
    await controller.play()
    setClip({ start: 2, limit: 10, stepCount: 2 })
    await controller.extend()
    engine.setTime(7)
    vi.advanceTimersByTime(100)
    expect(last()?.status).toBe('playing')
  })

  it('sin límite espera al final nativo', async () => {
    const { engine, controller, last } = setup({ start: 0, limit: null, stepCount: 0 })
    await controller.play()
    engine.setTime(500)
    vi.advanceTimersByTime(500)
    expect(last()?.status).toBe('playing')
    engine.emitEnded()
    expect(last()).toEqual({ status: 'ended' })
  })

  it('si el navegador bloquea el sonido informa y queda en pausa', async () => {
    const { engine, controller, last } = setup()
    engine.blockPlay()
    await controller.play()
    expect(last()).toEqual({ status: 'paused', blocked: true })
    await controller.play()
    expect(last()).toEqual({ status: 'playing', blocked: false })
    // no vuelve a saltar al inicio al reanudar
    expect(engine.calls.filter((c) => c.startsWith('seek'))).toEqual(['seek:2'])
  })

  it('dos play seguidos antes de que el motor responda solo arrancan una vez', async () => {
    const { engine, controller } = setup()
    await Promise.all([controller.play(), controller.play()])
    expect(engine.calls.filter((c) => c === 'play')).toHaveLength(1)
  })

  it('destroy detiene el bucle y destruye el motor', async () => {
    const { engine, controller } = setup()
    await controller.play()
    controller.destroy()
    expect(engine.destroyed).toBe(true)
    engine.setTime(99)
    const n = engine.calls.length
    vi.advanceTimersByTime(1000)
    expect(engine.calls).toHaveLength(n)
  })
})
