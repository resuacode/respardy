import { youtubePlayerVars } from './clip'
import { ERROR_YOUTUBE_OFFLINE, ERROR_YOUTUBE_UNAVAILABLE, type EngineFactory } from './engine'

// Tipos mínimos de la API de iframe de YouTube (sin dependencias nuevas)
interface YtPlayer {
  playVideo: () => void
  pauseVideo: () => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  getCurrentTime: () => number
  getIframe: () => HTMLIFrameElement
  destroy: () => void
}
interface YtNamespace {
  Player: new (
    target: HTMLElement,
    options: {
      host: string
      videoId: string
      playerVars: Record<string, unknown>
      events: {
        onReady: () => void
        onStateChange: (e: { data: number }) => void
        onError: (e: { data: number }) => void
      }
    },
  ) => YtPlayer
}
declare global {
  interface Window {
    YT?: YtNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

const API_URL = 'https://www.youtube.com/iframe_api'
const HOST = 'https://www.youtube-nocookie.com'
/** Tiempo máximo para tener el reproductor listo (script + iframe). */
export const READY_TIMEOUT_MS = 10_000
/** Si no hay buffering ni reproducción tras `playVideo`, el navegador lo ha bloqueado. */
export const BLOCK_TIMEOUT_MS = 1_500
const IFRAME_TITLE = 'Reproductor de vídeo'

let apiPromise: Promise<YtNamespace> | null = null

/** Olvida la carga de la API (reintentos y tests). */
export function resetYoutubeApi() {
  apiPromise = null
}

function loadApi(): Promise<YtNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  apiPromise ??= new Promise<YtNamespace>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve(window.YT!)
    }
    const script = document.createElement('script')
    script.src = API_URL
    script.async = true
    script.onerror = () => {
      apiPromise = null
      reject(new Error('No se pudo cargar la API de YouTube'))
    }
    document.head.append(script)
  })
  return apiPromise
}

/** Motor del reproductor incrustado de YouTube (dominio sin cookies, sin interfaz). */
export const createYoutubeEngine: EngineFactory = ({ media, host, events }) => {
  if (media.kind !== 'youtube') throw new Error('createYoutubeEngine solo admite YouTube')
  let destroyed = false
  let failed = false
  let player: YtPlayer | null = null
  let settle: (result: 'started' | 'blocked' | 'failed') => void = () => undefined
  let resolveReady: (p: YtPlayer | null) => void = () => undefined

  const fail = (message: string) => {
    if (destroyed || failed) return
    failed = true
    clearTimeout(readyTimer)
    events.onError(message)
    resolveReady(null)
    settle('failed')
  }

  const readyTimer = setTimeout(() => {
    if (player) return
    apiPromise = null
    fail(ERROR_YOUTUBE_OFFLINE)
  }, READY_TIMEOUT_MS)

  const ready = new Promise<YtPlayer | null>((resolve) => {
    resolveReady = resolve
    loadApi().then(
      (YT) => {
        if (destroyed || failed) return resolve(null)
        const target = document.createElement('div')
        host?.append(target)
        const p = new YT.Player(target, {
          host: HOST,
          videoId: media.videoId,
          playerVars: youtubePlayerVars(window.location.origin),
          events: {
            onReady: () => {
              if (destroyed || failed) return
              clearTimeout(readyTimer)
              const frame = p.getIframe()
              frame.title = IFRAME_TITLE
              frame.classList.add('media__frame')
              player = p
              resolve(p)
            },
            onStateChange: ({ data }) => {
              if (destroyed) return
              if (data === 0) events.onEnded()
              if (data === 1 || data === 3) settle('started')
            },
            onError: () => fail(ERROR_YOUTUBE_UNAVAILABLE),
          },
        })
      },
      () => fail(ERROR_YOUTUBE_OFFLINE),
    )
  })

  return {
    async play() {
      const p = await ready
      if (!p || failed || destroyed) return 'failed'
      return new Promise((resolve) => {
        const timer = setTimeout(() => settle('blocked'), BLOCK_TIMEOUT_MS)
        settle = (result) => {
          clearTimeout(timer)
          settle = () => undefined
          resolve(result)
        }
        p.playVideo()
      })
    },
    pause: () => player?.pauseVideo(),
    seek: (seconds) => player?.seekTo(seconds, true),
    time: () => player?.getCurrentTime() ?? 0,
    destroy() {
      destroyed = true
      clearTimeout(readyTimer)
      settle('failed')
      player?.destroy()
      player = null
    },
  }
}
