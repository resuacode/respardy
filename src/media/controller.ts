import type { Clip } from './clip'
import type { MediaEngine } from './engine'
import type { PlaybackView } from './playback'

export const TICK_MS = 100

interface Options {
  engine: MediaEngine
  /** Fragmento vigente (cambia con la pista). */
  getClip: () => Clip
  /** Comunica un cambio del estado real de reproducción. */
  report: (patch: Partial<PlaybackView>) => void
}

export interface ClipController {
  play: () => Promise<void>
  pause: () => void
  replay: () => Promise<void>
  /** Se llamó tras ampliar el límite (siguiente pista). */
  extend: () => Promise<void>
  /** El motor avisa de que el medio terminó solo. */
  handleNativeEnd: () => void
  destroy: () => void
}

/** Reproduce un fragmento sobre un motor: empieza en el inicio y se detiene en el límite. */
export function createClipController({ engine, getClip, report }: Options): ClipController {
  let status: PlaybackView['status'] = 'idle'
  let timer: ReturnType<typeof setInterval> | null = null
  let starting = false

  const stopLoop = () => {
    if (timer) clearInterval(timer)
    timer = null
  }

  function finish() {
    stopLoop()
    status = 'ended'
    report({ status: 'ended' })
  }

  function tick() {
    const { limit } = getClip()
    if (limit !== null && engine.time() >= limit) {
      engine.pause()
      finish()
    }
  }

  async function start(fromStart: boolean) {
    // Una orden repetida mientras el motor aún responde no vuelve a arrancar
    if (starting) return
    starting = true
    if (fromStart) engine.seek(getClip().start)
    const result = await engine.play().finally(() => void (starting = false))
    if (result === 'blocked') {
      stopLoop()
      status = 'paused'
      report({ status: 'paused', blocked: true })
    } else if (result === 'started') {
      status = 'playing'
      report({ status: 'playing', blocked: false })
      stopLoop()
      timer = setInterval(tick, TICK_MS)
    }
  }

  return {
    play: () => (status === 'playing' ? Promise.resolve() : start(status !== 'paused')),
    replay: () => start(true),
    pause() {
      if (status !== 'playing') return
      stopLoop()
      engine.pause()
      status = 'paused'
      report({ status: 'paused' })
    },
    extend: () => (status === 'ended' ? start(false) : Promise.resolve()),
    handleNativeEnd: finish,
    destroy() {
      stopLoop()
      engine.destroy()
    },
  }
}
