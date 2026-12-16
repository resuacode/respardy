import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createHtmlEngine } from './htmlEngine'

const media = { kind: 'file', src: 'media/a.wav', start: 1, end: 3 } as const

function setup(kind: 'audio' | 'video' = 'audio') {
  const host = document.createElement('div')
  document.body.append(host)
  const events = { onEnded: vi.fn(), onError: vi.fn() }
  const engine = createHtmlEngine({ media, kind, host, events })
  const el = host.querySelector(kind)!
  return { host, events, engine, el }
}

describe('createHtmlEngine', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('crea el elemento con la URL de la base y sin controles nativos', () => {
    const { el } = setup()
    expect(el.getAttribute('src')).toBe(
      `${import.meta.env.BASE_URL.replace(/\/$/, '')}/media/a.wav`,
    )
    expect(el).not.toHaveAttribute('controls')
  })

  it('para vídeo usa un elemento video en línea', () => {
    const { el } = setup('video')
    expect(el.tagName).toBe('VIDEO')
    expect((el as HTMLVideoElement).playsInline).toBe(true)
  })

  it('play resuelve started', async () => {
    const { engine } = setup()
    await expect(engine.play()).resolves.toBe('started')
  })

  it('NotAllowedError → blocked, sin error de carga', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(
      new DOMException('x', 'NotAllowedError'),
    )
    const { engine, events } = setup()
    await expect(engine.play()).resolves.toBe('blocked')
    expect(events.onError).not.toHaveBeenCalled()
  })

  it('formato no soportado → failed con mensaje en español', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(
      new DOMException('x', 'NotSupportedError'),
    )
    const { engine, events } = setup()
    await expect(engine.play()).resolves.toBe('failed')
    expect(events.onError).toHaveBeenCalledWith(
      expect.stringMatching(/No se ha podido cargar el audio/),
    )
  })

  it('una reproducción interrumpida (AbortError) no es un error', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(
      new DOMException('x', 'AbortError'),
    )
    const { engine, events } = setup()
    await expect(engine.play()).resolves.toBe('failed')
    expect(events.onError).not.toHaveBeenCalled()
  })

  it('el evento error del elemento avisa con el mensaje del tipo', () => {
    const { el, events } = setup('video')
    el.dispatchEvent(new Event('error'))
    expect(events.onError).toHaveBeenCalledWith(
      expect.stringMatching(/No se ha podido cargar el vídeo/),
    )
  })

  it('el evento ended avisa del final natural', () => {
    const { el, events } = setup()
    el.dispatchEvent(new Event('ended'))
    expect(events.onEnded).toHaveBeenCalled()
  })

  it('seek y time usan currentTime; pause pausa', () => {
    const { engine, el } = setup()
    engine.seek(2.5)
    expect((el as HTMLMediaElement).currentTime).toBe(2.5)
    expect(engine.time()).toBe(2.5)
    engine.pause()
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
  })

  it('destroy retira el elemento y deja de avisar', () => {
    const { engine, host, el, events } = setup()
    engine.destroy()
    expect(host.children).toHaveLength(0)
    el.dispatchEvent(new Event('error'))
    expect(events.onError).not.toHaveBeenCalled()
  })
})
