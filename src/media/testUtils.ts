import type { EngineEvents, EngineFactory, MediaEngine } from './engine'

/** Motor falso: registra llamadas y deja controlar el reloj y los eventos desde el test. */
export interface FakeEngine extends MediaEngine {
  calls: string[]
  events: EngineEvents
  current: number
  playing: boolean
  destroyed: boolean
  /** Hace que el próximo `play()` lo bloquee el navegador. */
  blockPlay: () => void
  setTime: (seconds: number) => void
  emitEnded: () => void
  emitError: (message: string) => void
}

export function createFakeEngine(events: EngineEvents): FakeEngine {
  let blocked = false
  const e: FakeEngine = {
    calls: [],
    events,
    current: 0,
    playing: false,
    destroyed: false,
    blockPlay: () => void (blocked = true),
    setTime: (s) => void (e.current = s),
    emitEnded: () => {
      e.playing = false
      events.onEnded()
    },
    emitError: (m) => events.onError(m),
    play: () => {
      e.calls.push('play')
      if (blocked) {
        blocked = false
        return Promise.resolve('blocked')
      }
      e.playing = true
      return Promise.resolve('started')
    },
    pause: () => {
      e.calls.push('pause')
      e.playing = false
    },
    seek: (s) => {
      e.calls.push(`seek:${s}`)
      e.current = s
    },
    time: () => e.current,
    destroy: () => {
      e.calls.push('destroy')
      e.destroyed = true
    },
  }
  return e
}

/** Fábrica falsa: guarda cada motor creado para inspeccionarlo desde el test. */
export function createFakeFactory() {
  const engines: FakeEngine[] = []
  const factory: EngineFactory = ({ events }) => {
    const engine = createFakeEngine(events)
    engines.push(engine)
    return engine
  }
  return { factory, engines, last: () => engines.at(-1)! }
}
