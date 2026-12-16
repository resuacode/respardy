import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createYoutubeEngine, resetYoutubeApi } from './youtubeEngine'
import { ERROR_YOUTUBE_OFFLINE, ERROR_YOUTUBE_UNAVAILABLE } from './engine'

const media = { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: 5, end: 9 } as const

interface Opts {
  host?: string
  videoId?: string
  playerVars: Record<string, unknown>
  events: {
    onReady: () => void
    onStateChange: (e: { data: number }) => void
    onError: (e: { data: number }) => void
  }
}

let created: FakePlayer[] = []
let allowAutoplay = true

class FakePlayer {
  time = 0
  calls: string[] = []
  iframe = document.createElement('iframe')
  target: HTMLElement
  opts: Opts
  constructor(target: HTMLElement, opts: Opts) {
    this.target = target
    this.opts = opts
    created.push(this)
    queueMicrotask(() => opts.events.onReady())
  }
  playVideo() {
    this.calls.push('play')
    if (allowAutoplay) this.opts.events.onStateChange({ data: 3 })
  }
  pauseVideo() {
    this.calls.push('pause')
  }
  seekTo(s: number) {
    this.calls.push(`seek:${s}`)
    this.time = s
  }
  getCurrentTime() {
    return this.time
  }
  getIframe() {
    return this.iframe
  }
  destroy() {
    this.calls.push('destroy')
  }
}

const scripts = () => document.querySelectorAll('script[src*="youtube.com/iframe_api"]')
const apiReady = () => {
  ;(window as unknown as { YT: unknown }).YT = { Player: FakePlayer }
  ;(window as unknown as { onYouTubeIframeAPIReady?: () => void }).onYouTubeIframeAPIReady?.()
}

function setup() {
  const host = document.createElement('div')
  document.body.append(host)
  const events = { onEnded: vi.fn(), onError: vi.fn() }
  const engine = createYoutubeEngine({ media, kind: 'video', host, events })
  return { host, events, engine }
}

describe('createYoutubeEngine', () => {
  beforeEach(() => {
    created = []
    allowAutoplay = true
    resetYoutubeApi()
    delete (window as unknown as { YT?: unknown }).YT
    scripts().forEach((s) => s.remove())
  })
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('inyecta el script una sola vez y crea el reproductor sin cookies y sin interfaz', async () => {
    const a = setup()
    const b = setup()
    expect(scripts()).toHaveLength(1)
    apiReady()
    await a.engine.play()
    await b.engine.play()
    expect(created).toHaveLength(2)
    expect(created[0]!.opts.host).toBe('https://www.youtube-nocookie.com')
    expect(created[0]!.opts.videoId).toBe('dQw4w9WgXcQ')
    expect(created[0]!.opts.playerVars).toMatchObject({ controls: 0, rel: 0, disablekb: 1 })
  })

  it('reutiliza window.YT si ya está cargada', async () => {
    apiReady()
    const { engine } = setup()
    await engine.play()
    expect(scripts()).toHaveLength(0)
    expect(created).toHaveLength(1)
  })

  it('el iframe lleva un título neutro', async () => {
    apiReady()
    const { engine } = setup()
    await engine.play()
    expect(created[0]!.iframe.title).toBe('Reproductor de vídeo')
  })

  it('play → started al pasar a buffering o reproduciendo', async () => {
    apiReady()
    const { engine } = setup()
    await expect(engine.play()).resolves.toBe('started')
    expect(created[0]!.calls).toContain('play')
  })

  it('sin cambio de estado en 1,5 s → blocked', async () => {
    vi.useFakeTimers()
    allowAutoplay = false
    apiReady()
    const { engine } = setup()
    const result = engine.play()
    await vi.advanceTimersByTimeAsync(1600)
    await expect(result).resolves.toBe('blocked')
  })

  it('seek, pause y time se delegan; time vale 0 antes de estar listo', async () => {
    const { engine } = setup()
    expect(engine.time()).toBe(0)
    apiReady()
    await engine.play()
    engine.seek(7)
    expect(engine.time()).toBe(7)
    engine.pause()
    expect(created[0]!.calls).toEqual(expect.arrayContaining(['seek:7', 'pause']))
  })

  it('el estado ENDED avisa del final natural', async () => {
    apiReady()
    const { engine, events } = setup()
    await engine.play()
    created[0]!.opts.events.onStateChange({ data: 0 })
    expect(events.onEnded).toHaveBeenCalled()
  })

  it.each([2, 5, 100, 101, 150])(
    'el error %i se comunica como vídeo no disponible',
    async (code) => {
      apiReady()
      const { engine, events } = setup()
      await engine.play()
      created[0]!.opts.events.onError({ data: code })
      expect(events.onError).toHaveBeenCalledWith(ERROR_YOUTUBE_UNAVAILABLE)
    },
  )

  it('un error durante play lo resuelve como failed', async () => {
    apiReady()
    allowAutoplay = false
    const { engine, events } = setup()
    const result = engine.play()
    await Promise.resolve()
    await Promise.resolve()
    created[0]!.opts.events.onError({ data: 100 })
    await expect(result).resolves.toBe('failed')
    expect(events.onError).toHaveBeenCalledTimes(1)
  })

  it('si el script no carga (onerror) avisa de que no hay conexión', async () => {
    const { engine, events } = setup()
    scripts()[0]!.dispatchEvent(new Event('error'))
    await expect(engine.play()).resolves.toBe('failed')
    expect(events.onError).toHaveBeenCalledWith(ERROR_YOUTUBE_OFFLINE)
  })

  it('si la API tarda más de 10 s avisa de que no hay conexión', async () => {
    vi.useFakeTimers()
    const { events } = setup()
    await vi.advanceTimersByTimeAsync(10_100)
    expect(events.onError).toHaveBeenCalledWith(ERROR_YOUTUBE_OFFLINE)
  })

  it('tras un fallo de carga se puede reintentar con un motor nuevo', async () => {
    setup()
    scripts()[0]!.dispatchEvent(new Event('error'))
    await Promise.resolve()
    scripts().forEach((s) => s.remove())
    const { engine } = setup()
    apiReady()
    await expect(engine.play()).resolves.toBe('started')
  })

  it('destroy destruye el reproductor y no vuelve a avisar', async () => {
    apiReady()
    const { engine, events } = setup()
    await engine.play()
    engine.destroy()
    expect(created[0]!.calls).toContain('destroy')
    created[0]!.opts.events.onError({ data: 100 })
    expect(events.onError).not.toHaveBeenCalled()
  })

  it('destroy antes de que cargue la API no crea el reproductor', async () => {
    const { engine } = setup()
    engine.destroy()
    apiReady()
    await Promise.resolve()
    await Promise.resolve()
    expect(created).toHaveLength(0)
  })
})
